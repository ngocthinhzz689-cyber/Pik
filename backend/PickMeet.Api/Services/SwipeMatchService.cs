using System.Globalization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Common;
using PickMeet.Api.Data;
using PickMeet.Api.Hubs;
using PickMeet.Api.Models;

namespace PickMeet.Api.Services;

public interface ISwipeMatchService
{
    Task<IReadOnlyList<PlayerCardDto>> GetNearbyPlayersAsync(int userId, double? userLat, double? userLng, int maxResults = 20, CancellationToken ct = default);
    Task<SwipeResultDto> SwipeAsync(int fromUserId, int toUserId, string action, CancellationToken ct = default);
}

public class PlayerCardDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = null!;
    public string? AvatarUrl { get; set; }
    public string? Level { get; set; }
    public double DistanceKm { get; set; }
    public string? AvailableTime { get; set; }
    public double CompatibilityScore { get; set; }
}

public class SwipeResultDto
{
    // Thêm 2 trường này để Frontend dễ dàng bắt thông báo và kiểm tra thành công
    public bool Success { get; set; }
    public string? Message { get; set; }

    public bool IsMatch { get; set; }
    public int? MatchId { get; set; }
    public List<CourtRecommendationDto>? RecommendedCourts { get; set; }
}

public class CourtRecommendationDto
{
    public int CourtId { get; set; }
    public string? CourtName { get; set; }
    public string? Address { get; set; }
    public double DistanceKm { get; set; }
}

public class SwipeMatchService : ISwipeMatchService
{
    private const double MaxDistanceKm = 10.0;
    private const double MaxSkillDiff = 0.5;
    private readonly AppDbContext _db;
    private readonly IProfileCompletionService _profileCompletion;
    private readonly IHubContext<MatchHub> _hubContext;

    public SwipeMatchService(AppDbContext db, IProfileCompletionService profileCompletion, IHubContext<MatchHub> hubContext)
    {
        _db = db;
        _profileCompletion = profileCompletion;
        _hubContext = hubContext;
    }

    public async Task<IReadOnlyList<PlayerCardDto>> GetNearbyPlayersAsync(
        int userId,
        double? userLat,
        double? userLng,
        int maxResults = 20,
        CancellationToken ct = default)
    {
        var currentUser = await _db.Users.FirstOrDefaultAsync(u => u.UserId == userId, ct);
        if (currentUser == null)
            throw new InvalidOperationException("User not found");

        if (!_profileCompletion.IsProfileComplete(currentUser))
            throw new InvalidOperationException("Profile incomplete. Please upload a profile photo, add your interests and set your location.");

        var lat = userLat ?? currentUser.Latitude;
        var lng = userLng ?? currentUser.Longitude;

        if (!lat.HasValue || !lng.HasValue)
            throw new InvalidOperationException("User location not set. Provide lat/lng or update user profile.");

        var userLevel = ParseLevel(currentUser.Level);

        var myAvailabilities = await _db.UserAvailabilities
            .Where(a => a.UserId == userId)
            .ToListAsync(ct);

        var alreadySwipedTo = await _db.UserLikes
            .Where(l => l.FromUserId == userId)
            .Select(l => l.ToUserId)
            .ToListAsync(ct);

        var myMatchIds = await _db.MatchParticipants
            .Where(p => p.UserId == userId)
            .Select(p => p.MatchId)
            .ToListAsync(ct);

        var existingMatchUserIds = await _db.MatchParticipants
            .Where(p => myMatchIds.Contains(p.MatchId) && p.UserId != userId)
            .Select(p => p.UserId)
            .Distinct()
            .ToListAsync(ct);

        var excludeIds = alreadySwipedTo.Union(existingMatchUserIds).Append(userId).ToHashSet();

        var candidates = await _db.Users
            .Where(u => !excludeIds.Contains(u.UserId) &&
                        u.IsLookingForMatch == true &&
                        u.Latitude != null &&
                        u.Longitude != null &&
                        u.Status == "active")
            .ToListAsync(ct);

        var candidateIds = candidates.Select(c => c.UserId).ToList();

        var availabilities = await _db.UserAvailabilities
            .Where(a => candidateIds.Contains(a.UserId))
            .ToListAsync(ct);

        var rankings = await _db.UserRankings
            .Where(r => r.UserId == userId || candidateIds.Contains(r.UserId))
            .ToListAsync(ct);

        var myRanking = rankings.FirstOrDefault(r => r.UserId == userId);

        var results = new List<PlayerCardDto>();

        foreach (var u in candidates)
        {
            var distance = GeoUtils.DistanceInKm(lat!.Value, lng!.Value, u.Latitude!.Value, u.Longitude!.Value);
            if (distance > MaxDistanceKm) continue;

            var otherLevel = ParseLevel(u.Level);
            if (userLevel.HasValue && otherLevel.HasValue)
            {
                var skillDiff = Math.Abs(userLevel.Value - otherLevel.Value);
                if (skillDiff > MaxSkillDiff) continue;
            }

            var avail = availabilities.Where(a => a.UserId == u.UserId).ToList();
            var availText = FormatAvailability(avail);

            var overlapScore = ComputeAvailabilityOverlap(myAvailabilities, avail);

            var skillDiffVal = userLevel.HasValue && otherLevel.HasValue
                ? Math.Abs(userLevel.Value - ParseLevel(u.Level)!.Value)
                : 0.5;

            int? myRating = myRanking?.Points;
            int? otherRating = rankings.FirstOrDefault(r => r.UserId == u.UserId)?.Points;

            var distancePenalty = distance * 5;
            var skillPenalty = skillDiffVal * 20;
            var availabilityBonus = overlapScore * 15;

            double eloPenalty = 0;
            double eloBonus = 0;
            if (myRating.HasValue && otherRating.HasValue)
            {
                var diff = Math.Abs(myRating.Value - otherRating.Value);
                eloPenalty = diff / 50.0;
                eloBonus = otherRating.Value / 400.0;
            }

            var compatibilityScore = 100
                                     - distancePenalty
                                     - skillPenalty
                                     - eloPenalty
                                     + availabilityBonus
                                     + eloBonus;

            compatibilityScore = Math.Max(0, Math.Min(100, compatibilityScore));

            results.Add(new PlayerCardDto
            {
                UserId = u.UserId,
                FullName = u.FullName ?? "Player",
                AvatarUrl = u.AvatarUrl,
                Level = u.Level ?? "3.0",
                DistanceKm = Math.Round(distance, 2),
                AvailableTime = availText,
                CompatibilityScore = Math.Round(compatibilityScore, 1)
            });
        }

        return results
            .OrderByDescending(r => r.CompatibilityScore)
            .ThenBy(r => r.DistanceKm)
            .Take(maxResults)
            .ToList();
    }

    public async Task<SwipeResultDto> SwipeAsync(int fromUserId, int toUserId, string action, CancellationToken ct = default)
    {
        if (action != "like" && action != "skip")
            throw new ArgumentException("Action must be 'like' or 'skip'", nameof(action));

        var fromUser = await _db.Users.FirstOrDefaultAsync(u => u.UserId == fromUserId, ct);
        var toUser = await _db.Users.FirstOrDefaultAsync(u => u.UserId == toUserId, ct);

        if (fromUser == null || toUser == null)
            throw new InvalidOperationException("User not found");

        var existing = await _db.UserLikes
            .FirstOrDefaultAsync(l => l.FromUserId == fromUserId && l.ToUserId == toUserId, ct);

        // NẾU ĐÃ CÓ RECORD, CẬP NHẬT LẠI TRẠNG THÁI THAY VÌ BÁO LỖI (Phòng trường hợp ấn nhầm)
        if (existing != null)
        {
            existing.Action = action;
            existing.CreatedAt = DateTime.UtcNow;
        }
        else
        {
            _db.UserLikes.Add(new UserLike
            {
                FromUserId = fromUserId,
                ToUserId = toUserId,
                Action = action,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _db.SaveChangesAsync(ct);

        if (action == "skip")
            return new SwipeResultDto { Success = true, IsMatch = false, Message = "Đã từ chối lời mời/Bỏ qua đối thủ." };

        // Kiểm tra đối phương đã Like mình chưa
        var mutualLike = await _db.UserLikes
            .AnyAsync(l => l.FromUserId == toUserId && l.ToUserId == fromUserId && l.Action == "like", ct);

        if (!mutualLike)
            return new SwipeResultDto { Success = true, IsMatch = false, Message = "Đã gửi lời mời. Đang chờ đối thủ đồng ý!" };

        // ================= CẢ 2 CÙNG LIKE -> TẠO TRẬN ĐẤU =================
        var match = await CreateMatchAndParticipantsAsync(fromUserId, toUserId, fromUser, toUser, ct);
        var courts = await GetRecommendedCourtsAsync(fromUser, toUser, ct);

        // BẮN SIGNALR: THÔNG BÁO CHO NGƯỜI ĐÃ GỬI LỜI MỜI (toUserId)
        await _hubContext.Clients.Group($"User_{toUserId}").SendAsync(
            "MatchAccepted",
            match.MatchId,
            $"{fromUser.FullName} đã chấp nhận lời mời ghép trận của bạn!"
        );

        return new SwipeResultDto
        {
            Success = true,
            IsMatch = true,
            MatchId = match.MatchId,
            Message = "Ghép đôi thành công! Bạn và đối thủ đã tạo thành một trận đấu.",
            RecommendedCourts = courts
        };
    }

    private async Task<Match> CreateMatchAndParticipantsAsync(int user1Id, int user2Id, User u1, User u2, CancellationToken ct)
    {
        var levelMin = MinLevel(u1.Level, u2.Level);
        var levelMax = MaxLevel(u1.Level, u2.Level);

        var match = new Match
        {
            HostUserId = user1Id,
            MatchDate = DateTime.UtcNow.Date,
            StartTime = DateTime.UtcNow.TimeOfDay,
            EndTime = (DateTime.UtcNow + TimeSpan.FromHours(1)).TimeOfDay,
            RequiredPlayers = 2,
            LevelMin = levelMin,
            LevelMax = levelMax,
            Status = "open",
            CreatedAt = DateTime.UtcNow
        };

        _db.Matches.Add(match);
        await _db.SaveChangesAsync(ct);

        _db.MatchParticipants.AddRange(
            new MatchParticipant { MatchId = match.MatchId, UserId = user1Id, Role = "host", JoinTime = DateTime.UtcNow },
            new MatchParticipant { MatchId = match.MatchId, UserId = user2Id, Role = "player", JoinTime = DateTime.UtcNow }
        );

        await _db.SaveChangesAsync(ct);
        return match;
    }

    private async Task<List<CourtRecommendationDto>> GetRecommendedCourtsAsync(User u1, User u2, CancellationToken ct)
    {
        if (u1.Latitude == null || u1.Longitude == null || u2.Latitude == null || u2.Longitude == null)
            return new List<CourtRecommendationDto>();

        var centerLat = (u1.Latitude.Value + u2.Latitude.Value) / 2;
        var centerLng = (u1.Longitude.Value + u2.Longitude.Value) / 2;

        var courts = await _db.Courts
            .Where(c => c.Lat != null && c.Lng != null)
            .ToListAsync(ct);

        return courts
            .Select(c => new
            {
                Court = c,
                Dist = GeoUtils.DistanceInKm(centerLat, centerLng, (double)c.Lat!, (double)c.Lng!)
            })
            .OrderBy(x => x.Dist)
            .Take(3)
            .Select(x => new CourtRecommendationDto
            {
                CourtId = x.Court.CourtId,
                CourtName = x.Court.CourtName,
                Address = x.Court.Address,
                DistanceKm = Math.Round(x.Dist, 2)
            })
            .ToList();
    }

    private static string FormatAvailability(List<UserAvailability> avail)
    {
        if (avail == null || avail.Count == 0) return "N/A";
        var first = avail.First();
        var day = first.DayOfWeek ?? "?";
        var start = first.StartTime?.ToString(@"hh\:mm") ?? "?";
        var end = first.EndTime?.ToString(@"hh\:mm") ?? "?";
        return $"{day} {start}-{end}";
    }

    private static double ComputeAvailabilityOverlap(List<UserAvailability> mine, List<UserAvailability> theirs)
    {
        if (mine == null || theirs == null || mine.Count == 0 || theirs.Count == 0)
            return 0;

        double myTotalMinutes = 0;
        double overlapMinutes = 0;

        var myByDay = mine
            .Where(a => a.StartTime.HasValue && a.EndTime.HasValue && a.EndTime > a.StartTime)
            .GroupBy(a => a.DayOfWeek ?? string.Empty)
            .ToDictionary(g => g.Key, g => g.ToList());

        var theirByDay = theirs
            .Where(a => a.StartTime.HasValue && a.EndTime.HasValue && a.EndTime > a.StartTime)
            .GroupBy(a => a.DayOfWeek ?? string.Empty)
            .ToDictionary(g => g.Key, g => g.ToList());

        foreach (var kvp in myByDay)
        {
            var day = kvp.Key;
            var mySlots = kvp.Value;

            foreach (var slot in mySlots)
            {
                var myStart = slot.StartTime!.Value;
                var myEnd = slot.EndTime!.Value;
                myTotalMinutes += (myEnd - myStart).TotalMinutes;

                if (!theirByDay.TryGetValue(day, out var theirSlots))
                    continue;

                foreach (var other in theirSlots)
                {
                    var otherStart = other.StartTime!.Value;
                    var otherEnd = other.EndTime!.Value;

                    var start = myStart > otherStart ? myStart : otherStart;
                    var end = myEnd < otherEnd ? myEnd : otherEnd;

                    if (end > start)
                    {
                        overlapMinutes += (end - start).TotalMinutes;
                    }
                }
            }
        }

        if (myTotalMinutes <= 0) return 0;
        var ratio = overlapMinutes / myTotalMinutes;
        return Math.Max(0, Math.Min(1, ratio));
    }

    private static double? ParseLevel(string? level) =>
        double.TryParse(level, NumberStyles.Any, CultureInfo.InvariantCulture, out var v) ? v : null;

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