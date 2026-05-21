using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Common;
using PickMeet.Api.Data;
using PickMeet.Api.Models;

namespace PickMeet.Api.Services;

public interface ICourtService
{
    Task<IReadOnlyList<Court>> GetNearbyCourtsAsync(double lat, double lng, int radiusKm, CancellationToken ct = default);
    Task<IReadOnlyList<CourtSchedule>> GetScheduleAsync(int courtId, DateTime date, CancellationToken ct = default);
    Task<int> BookCourtAsync(int userId, int courtId, int matchId, DateTime date, TimeSpan start, TimeSpan end, CancellationToken ct = default);
    Task<IReadOnlyList<Court>> RecommendCourtsForMatchAsync(int matchId, CancellationToken ct = default);
    Task<int> BulkInsertAsync(IEnumerable<Court> courts, CancellationToken ct = default);
}

public class CourtService : ICourtService
{
    private readonly AppDbContext _db;

    public CourtService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<Court>> GetNearbyCourtsAsync(double lat, double lng, int radiusKm, CancellationToken ct = default)
    {
        var courts = await _db.Courts.ToListAsync(ct);

        return courts
            .Where(c => c.Lat != null && c.Lng != null)
            .Select(c => new
            {
                Court = c,
                Dist = GeoUtils.DistanceInKm(lat, lng, (double)c.Lat!, (double)c.Lng!)
            })
            .Where(x => x.Dist <= radiusKm)
            .OrderBy(x => x.Dist)
            .Select(x => x.Court)
            .ToList();
    }

    public async Task<IReadOnlyList<CourtSchedule>> GetScheduleAsync(int courtId, DateTime date, CancellationToken ct = default)
    {
        var list = await _db.CourtSchedules
            .Where(s => s.CourtId == courtId && s.Date == date.Date)
            .OrderBy(s => s.StartTime)
            .ToListAsync(ct);
        return list;
    }

    public async Task<int> BookCourtAsync(int userId, int courtId, int matchId, DateTime date, TimeSpan start, TimeSpan end, CancellationToken ct = default)
    {
        var scheduleOk = await _db.CourtSchedules.AnyAsync(s =>
            s.CourtId == courtId &&
            s.Date == date.Date &&
            s.IsAvailable == true &&
            s.StartTime <= start &&
            s.EndTime >= end, ct);

        if (!scheduleOk)
            throw new InvalidOperationException("Court not available at this time");

        var overlap = await _db.CourtBookings.AnyAsync(b =>
            b.CourtId == courtId &&
            b.BookingDate == date.Date &&
            b.StartTime < end &&
            b.EndTime > start, ct);

        if (overlap)
            throw new InvalidOperationException("Court already booked");

        var booking = new CourtBooking
        {
            UserId = userId,
            CourtId = courtId,
            MatchId = matchId,
            BookingDate = date.Date,
            StartTime = start,
            EndTime = end
        };

        _db.CourtBookings.Add(booking);
        await _db.SaveChangesAsync(ct);

        return booking.BookingId;
    }

    public async Task<IReadOnlyList<Court>> RecommendCourtsForMatchAsync(int matchId, CancellationToken ct = default)
    {
        var players = await _db.MatchParticipants
            .Where(p => p.MatchId == matchId)
            .Join(_db.Users, p => p.UserId, u => u.UserId, (p, u) => u)
            .ToListAsync(ct);

        if (players.Count < 2)
            return Array.Empty<Court>();

        var p1 = players[0];
        var p2 = players[1];

        if (p1.Latitude == null || p1.Longitude == null || p2.Latitude == null || p2.Longitude == null)
            return Array.Empty<Court>();

        var centerLat = (p1.Latitude.Value + p2.Latitude.Value) / 2;
        var centerLng = (p1.Longitude.Value + p2.Longitude.Value) / 2;

        var courts = await _db.Courts.ToListAsync(ct);

        return courts
            .Where(c => c.Lat != null && c.Lng != null)
            .Select(c => new
            {
                Court = c,
                Dist = GeoUtils.DistanceInKm(centerLat, centerLng, (double)c.Lat!, (double)c.Lng!)
            })
            .OrderBy(x => x.Dist)
            .Take(3)
            .Select(x => x.Court)
            .ToList();
    }

    public async Task<int> BulkInsertAsync(IEnumerable<Court> courts, CancellationToken ct = default)
    {
        _db.Courts.AddRange(courts);
        return await _db.SaveChangesAsync(ct);
    }
}

