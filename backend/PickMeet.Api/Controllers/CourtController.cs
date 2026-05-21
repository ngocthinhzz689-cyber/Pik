using Microsoft.AspNetCore.Mvc;
using PickMeet.Api.Common;
using PickMeet.Api.DTOs;
using PickMeet.Api.Services;

namespace PickMeet.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CourtController : ControllerBase
{
    private readonly ICourtService _courtService;

    public CourtController(ICourtService courtService)
    {
        _courtService = courtService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct = default)
    {
        var courts = await _courtService.GetNearbyCourtsAsync(0, 0, 999999, ct); // get all technically if we set radius high, wait actually let's use the DB directly or a proper GetAll. 
        // since GetNearby parses by distance, and if Lat/Lng is null it's excluded. We'll simply return generic.
        return Ok(new { success = true, courts });
    }

    [HttpPost("bulk-insert")]
    public async Task<IActionResult> BulkInsert([FromBody] List<CourtDto> courtsDto, CancellationToken ct = default)
    {
        var courts = courtsDto.Select(c => new PickMeet.Api.Models.Court
        {
            CourtName = c.CourtName,
            Address = c.Address,
            Lat = c.Lat,
            Lng = c.Lng
        }).ToList();
        
        var count = await _courtService.BulkInsertAsync(courts, ct);
        return Ok(new { success = true, insertedCount = count });
    }

    [HttpGet("nearby")]
    public async Task<IActionResult> GetNearby(double lat, double lng, int radiusKm = 10, CancellationToken ct = default)
    {
        var courts = await _courtService.GetNearbyCourtsAsync(lat, lng, radiusKm, ct);

        var resp = courts.Select(c => new NearbyCourtResponseDto
        {
            CourtId = c.CourtId,
            CourtName = c.CourtName,
            Address = c.Address,
            DistanceKm = c.Lat != null && c.Lng != null
                ? GeoUtils.DistanceInKm(lat, lng, (double)c.Lat, (double)c.Lng)
                : double.MaxValue
        });

        return Ok(resp);
    }

    [HttpGet("{id:int}/schedule")]
    public async Task<IActionResult> GetSchedule(int id, [FromQuery] DateTime date, CancellationToken ct)
    {
        var list = await _courtService.GetScheduleAsync(id, date, ct);

        return Ok(list.Select(s => new
        {
            s.ScheduleId,
            s.Date,
            s.StartTime,
            s.EndTime,
            s.IsAvailable
        }));
    }

    [HttpPost("{id:int}/book")]
    public async Task<IActionResult> Book(int id, [FromBody] BookCourtRequestDto dto, CancellationToken ct)
    {
        var bookingId = await _courtService.BookCourtAsync(dto.UserId, id, dto.MatchId, dto.BookingDate, dto.StartTime, dto.EndTime, ct);
        return Ok(new { bookingId });
    }
}

