using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Common;
using PickMeet.Api.Data;
using PickMeet.Api.DTOs;
using PickMeet.Api.Models;
using System.Globalization;

namespace PickMeet.Api.Services;

public interface IMatchService
{
    Task<Match?> FindOpponentsAsync(int userId, DateTime preferredTime, TimeSpan duration, CancellationToken ct = default);
    Task<Match?> GetMatchAsync(int matchId, CancellationToken ct = default);
    Task<IReadOnlyList<MatchParticipant>> GetParticipantsAsync(int matchId, CancellationToken ct = default);
    Task<List<NearbyPlayerDto>> GetNearbyPlayersAsync(int currentUserId, FindMatchFilterDto filter, CancellationToken ct = default);

    // BỔ SUNG: Lấy danh sách trận đấu và Rời trận
    Task<List<MyMatchItemDto>> GetMyMatchesAsync(int userId, CancellationToken ct = default);
    Task<bool> LeaveMatchAsync(int matchId, int userId, CancellationToken ct = default);
}

public class MatchService : IMatchService
{
    private readonly AppDbContext _db;

    public MatchService(AppDbContext db)
    {
        _db = db;
    }

    // ================== BỔ SUNG: LẤY DANH SÁCH TRẬN THẬT ==================
    public async Task<List<MyMatchItemDto>> GetMyMatchesAsync(int userId, CancellationToken ct = default)
    {
        var myMatchIds = await _db.MatchParticipants
            .Where(p => p.UserId == userId)
            .Select(p => p.MatchId)
            .ToListAsync(ct);

        var matches = await _db.Matches
            .Where(m => myMatchIds.Contains(m.MatchId))
            .OrderByDescending(m => m.MatchDate).ThenByDescending(m => m.StartTime)
            .ToListAsync(ct);

        var result = new List<MyMatchItemDto>();
        foreach (var m in matches)
        {
            var participants = await _db.MatchParticipants
                .Where(p => p.MatchId == m.MatchId && p.UserId != userId)
                .Join(_db.Users, p => p.UserId, u => u.UserId, (p, u) => new NearbyPlayerDto
                {
                    UserId = u.UserId,
                    FullName = u.FullName,
                    AvatarUrl = u.AvatarUrl,
                    Level = u.Level,
                    Gender = u.Gender,
                    DateOfBirth = u.DateOfBirth
                }).ToListAsync(ct);

            var courtName = "Chưa chốt sân";
            if (m.CourtId.HasValue)
            {
                var court = await _db.Courts.FirstOrDefaultAsync(c => c.CourtId == m.CourtId.Value, ct);
                if (court != null) courtName = court.CourtName;
            }

            result.Add(new MyMatchItemDto
            {
                MatchId = m.MatchId,
                Status = m.Status?.ToLower() ?? "upcoming",
                MatchDate = m.MatchDate?.ToString("dd/MM/yyyy") ?? "Chưa rõ",
                Time = m.StartTime?.ToString(@"hh\:mm") ?? "Chưa rõ",
                CourtName = courtName,
                Players = participants
            });
        }
        return result;
    }

    public async Task<bool> LeaveMatchAsync(int matchId, int userId, CancellationToken ct = default)
    {
        var participant = await _db.MatchParticipants
            .FirstOrDefaultAsync(p => p.MatchId == matchId && p.UserId == userId, ct);

        if (participant == null) return false;

        _db.MatchParticipants.Remove(participant);
        await _db.SaveChangesAsync(ct);
        return true;
    }
    // ======================================================================

    public async Task<List<NearbyPlayerDto>> GetNearbyPlayersAsync(int currentUserId, FindMatchFilterDto filter, CancellationToken ct = default)
    {
        var currentUser = await _db.Users.FirstOrDefaultAsync(u => u.UserId == currentUserId, ct);
        if (currentUser == null || currentUser.Latitude == null || currentUser.Longitude == null)
        {
            throw new InvalidOperationException("Chưa có thông tin vị trí của người dùng. Vui lòng cập nhật vị trí trước.");
        }

        var latStr = currentUser.Latitude.Value.ToString(CultureInfo.InvariantCulture);
        var lngStr = currentUser.Longitude.Value.ToString(CultureInfo.InvariantCulture);
        var location = $"POINT({lngStr} {latStr})";

        var sqlQuery = $@"
            SELECT TOP 10 *
            FROM Users 
            WHERE UserId != {currentUserId} 
              AND IsLookingForMatch = 1 
              AND Latitude IS NOT NULL 
              AND Longitude IS NOT NULL
              AND GEOGRAPHY::Point(Latitude, Longitude, 4326).STDistance(GEOGRAPHY::STGeomFromText('{location}', 4326)) <= 10000
        ";

        if (!string.IsNullOrEmpty(filter.PreferredGender))
        {
            sqlQuery += $" AND Gender = '{filter.PreferredGender}'";
        }

        if (!string.IsNullOrEmpty(filter.PreferredLevel))
        {
            sqlQuery += $" AND Level = '{filter.PreferredLevel}'";
        }

        if (filter.MinAge.HasValue)
        {
            sqlQuery += $" AND DATEDIFF(YEAR, DateOfBirth, GETDATE()) >= {filter.MinAge.Value}";
        }
        if (filter.MaxAge.HasValue)
        {
            sqlQuery += $" AND DATEDIFF(YEAR, DateOfBirth, GETDATE()) <= {filter.MaxAge.Value}";
        }

        sqlQuery += $" ORDER BY GEOGRAPHY::Point(Latitude, Longitude, 4326).STDistance(GEOGRAPHY::STGeomFromText('{location}', 4326)) ASC";

        var nearbyUsers = await _db.Users.FromSqlRaw(sqlQuery).ToListAsync(ct);

        return nearbyUsers.Select(u => new NearbyPlayerDto
        {
            UserId = u.UserId,
            FullName = u.FullName,
            AvatarUrl = u.AvatarUrl,
            Level = u.Level,
            Gender = u.Gender,
            DateOfBirth = u.DateOfBirth
        }).ToList();
    }

    public async Task<Match?> FindOpponentsAsync(int userId, DateTime preferredTime, TimeSpan duration, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.UserId == userId, ct);
        if (user == null)
            throw new InvalidOperationException("User not found");

        if (user.Latitude == null || user.Longitude == null)
            throw new InvalidOperationException("User location not set");

        if (user.IsLookingForMatch != true)
            throw new InvalidOperationException("User is not looking for a match");

        var userLevel = ParseLevel(user.Level);

        var request = new MatchRequest
        {
            UserId = userId,
            PreferredLevel = user.Level,
            MaxDistanceKm = 10,
            PreferredTime = preferredTime,
            Status = "pending",
            CreatedAt = DateTime.UtcNow
        };

        _db.MatchRequests.Add(request);
        await _db.SaveChangesAsync(ct);

        var myEnd = preferredTime + duration;

        var candidates = await _db.MatchRequests
            .Where(r => r.Status == "pending" && r.UserId != userId && r.PreferredTime != null)
            .Join(_db.Users, r => r.UserId, u => u.UserId, (r, u) => new { Request = r, User = u })
            .Where(x => x.User.IsLookingForMatch == true &&
                        x.User.Latitude != null &&
                        x.User.Longitude != null)
            .ToListAsync(ct);

        var scored = new List<(MatchRequest Req, User Other, double Dist, double SkillDiff)>();

        foreach (var x in candidates)
        {
            var otherLevel = ParseLevel(x.User.Level);
            if (!userLevel.HasValue || !otherLevel.HasValue) continue;

            var distance = GeoUtils.DistanceInKm(
                user.Latitude!.Value,
                user.Longitude!.Value,
                x.User.Latitude!.Value,
                x.User.Longitude!.Value);

            var skillDiff = Math.Abs(userLevel.Value - otherLevel.Value);
            if (distance > 10 || skillDiff > 0.5) continue;

            var otherStart = x.Request.PreferredTime!.Value;
            var otherEnd = otherStart + duration;
            var overlap = otherStart < myEnd && otherEnd > preferredTime;
            if (!overlap) continue;

            var available = await AreUsersAvailableAtAsync(userId, x.User.UserId, preferredTime, duration, ct);
            if (!available) continue;

            scored.Add((x.Request, x.User, distance, skillDiff));
        }

        var chosen = scored
            .OrderBy(x => x.Dist)
            .ThenBy(x => x.SkillDiff)
            .FirstOrDefault();

        if (chosen.Req == null)
        {
            return null;
        }

        var match = new Match
        {
            HostUserId = userId,
            MatchDate = preferredTime.Date,
            StartTime = preferredTime.TimeOfDay,
            EndTime = (preferredTime + duration).TimeOfDay,
            RequiredPlayers = 2,
            LevelMin = MinLevel(user.Level, chosen.Other.Level),
            LevelMax = MaxLevel(user.Level, chosen.Other.Level),
            Status = "open",
            CreatedAt = DateTime.UtcNow
        };

        _db.Matches.Add(match);
        await _db.SaveChangesAsync(ct);

        _db.MatchParticipants.AddRange(
            new MatchParticipant
            {
                MatchId = match.MatchId,
                UserId = userId,
                Role = "host",
                JoinTime = DateTime.UtcNow
            },
            new MatchParticipant
            {
                MatchId = match.MatchId,
                UserId = chosen.Other.UserId,
                Role = "player",
                JoinTime = DateTime.UtcNow
            });

        request.Status = "matched";
        request.MatchId = match.MatchId;
        chosen.Req.Status = "matched";
        chosen.Req.MatchId = match.MatchId;

        await _db.SaveChangesAsync(ct);

        return match;
    }

    public Task<Match?> GetMatchAsync(int matchId, CancellationToken ct = default)
    {
        return _db.Matches.FirstOrDefaultAsync(m => m.MatchId == matchId, ct);
    }

    public async Task<IReadOnlyList<MatchParticipant>> GetParticipantsAsync(int matchId, CancellationToken ct = default)
    {
        var list = await _db.MatchParticipants
            .Where(p => p.MatchId == matchId)
            .ToListAsync(ct);

        return list;
    }

    private async Task<bool> AreUsersAvailableAtAsync(int user1Id, int user2Id, DateTime start, TimeSpan duration, CancellationToken ct)
    {
        var day = start.DayOfWeek.ToString();
        var tStart = start.TimeOfDay;
        var tEnd = tStart + duration;

        var a1 = await _db.UserAvailabilities
            .Where(a => a.UserId == user1Id && a.DayOfWeek == day)
            .ToListAsync(ct);

        var a2 = await _db.UserAvailabilities
            .Where(a => a.UserId == user2Id && a.DayOfWeek == day)
            .ToListAsync(ct);

        bool ok1 = a1.Any(a => a.StartTime <= tStart && a.EndTime >= tEnd);
        bool ok2 = a2.Any(a => a.StartTime <= tStart && a.EndTime >= tEnd);

        return ok1 && ok2;
    }

    private static double? ParseLevel(string? level)
    {
        return double.TryParse(level, NumberStyles.Any, CultureInfo.InvariantCulture, out var v)
            ? v
            : null;
    }

    private static string? MinLevel(string? a, string? b)
    {
        var pa = ParseLevel(a);
        var pb = ParseLevel(b);
        if (!pa.HasValue || !pb.HasValue) return null;
        return Math.Min(pa.Value, pb.Value).ToString("0.0", CultureInfo.InvariantCulture);
    }

    private static string? MaxLevel(string? a, string? b)
    {
        var pa = ParseLevel(a);
        var pb = ParseLevel(b);
        if (!pa.HasValue || !pb.HasValue) return null;
        return Math.Max(pa.Value, pb.Value).ToString("0.0", CultureInfo.InvariantCulture);
    }
}