using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Data;
using PickMeet.Api.DTOs;
using PickMeet.Api.Hubs;
using PickMeet.Api.Models;
using PickMeet.Api.Services;
using System.Text.Json.Serialization;

namespace PickMeet.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MatchController : ControllerBase
{
    private readonly IMatchService _matchService;
    private readonly ISwipeMatchService _swipeMatchService;
    private readonly ICourtService _courtService;
    private readonly AppDbContext _db;

    public MatchController(IMatchService matchService, ISwipeMatchService swipeMatchService, ICourtService courtService, AppDbContext db)
    {
        _matchService = matchService;
        _swipeMatchService = swipeMatchService;
        _courtService = courtService;
        _db = db;
    }

    // ================= BỔ SUNG: API LẤY TRẬN THẬT VÀ RỜI TRẬN =================
    [HttpGet("my-matches/{userId}")]
    public async Task<IActionResult> GetMyMatches(int userId, CancellationToken ct)
    {
        var data = await _matchService.GetMyMatchesAsync(userId, ct);
        return Ok(data);
    }

    [HttpPost("{matchId}/leave")]
    public async Task<IActionResult> LeaveMatch(int matchId, [FromBody] int userId, CancellationToken ct)
    {
        var success = await _matchService.LeaveMatchAsync(matchId, userId, ct);
        if (!success) return BadRequest("Không thể rời trận hoặc bạn không nằm trong trận này.");
        return Ok(new { message = "Đã rời trận thành công" });
    }
    // =========================================================================

    [HttpPost("find-nearby")]
    public async Task<IActionResult> FindNearbyPlayers(
        [FromQuery] int currentUserId,
        [FromBody] FindMatchFilterDto filter,
        CancellationToken ct)
    {
        try
        {
            var players = await _matchService.GetNearbyPlayersAsync(currentUserId, filter, ct);
            return Ok(new { success = true, data = players });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [HttpGet("nearby-players")]
    public async Task<IActionResult> GetNearbyPlayers(
        [FromQuery] int userId,
        [FromQuery] double? lat,
        [FromQuery] double? lng,
        [FromQuery] int maxResults = 20,
        CancellationToken ct = default)
    {
        var players = await _swipeMatchService.GetNearbyPlayersAsync(userId, lat, lng, maxResults, ct);
        return Ok(players);
    }

    [HttpPost("swipe")]
    public async Task<IActionResult> Swipe([FromBody] SwipeRequestDto dto, CancellationToken ct = default)
    {
        var result = await _swipeMatchService.SwipeAsync(dto.FromUserId, dto.ToUserId, dto.Action, ct);
        return Ok(result);
    }

    [HttpPost("find-opponent")]
    public async Task<IActionResult> FindOpponent([FromBody] FindOpponentRequestDto dto, CancellationToken ct)
    {
        var match = await _matchService.FindOpponentsAsync(
            dto.UserId,
            dto.PreferredTime,
            TimeSpan.FromMinutes(dto.DurationMinutes),
            ct);

        if (match == null)
        {
            return Accepted(new { message = "Waiting for opponent" });
        }

        var courts = await _courtService.RecommendCourtsForMatchAsync(match.MatchId, ct);

        return Ok(new
        {
            matchId = match.MatchId,
            recommendedCourts = courts.Select(c => new { c.CourtId, c.CourtName, c.Address })
        });
    }

    [HttpGet("{id:int}/status")]
    public async Task<ActionResult<MatchStatusResponseDto>> GetStatus(int id, CancellationToken ct)
    {
        var match = await _matchService.GetMatchAsync(id, ct);
        if (match == null) return NotFound();

        var participants = await _db.MatchParticipants
            .Where(p => p.MatchId == id)
            .Select(p => p.UserId)
            .ToListAsync(ct);

        string? courtName = null;
        if (match.CourtId.HasValue)
        {
            courtName = await _db.Courts
                .Where(c => c.CourtId == match.CourtId.Value)
                .Select(c => c.CourtName)
                .FirstOrDefaultAsync(ct);
        }

        var resp = new MatchStatusResponseDto
        {
            MatchId = match.MatchId,
            Status = match.Status ?? "open",
            MatchDate = match.MatchDate,
            StartTime = match.StartTime,
            EndTime = match.EndTime,
            CourtId = match.CourtId,
            CourtName = courtName,
            PlayerIds = participants
        };

        return Ok(resp);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetDetails(int id, CancellationToken ct)
    {
        var match = await _matchService.GetMatchAsync(id, ct);
        if (match == null) return NotFound();

        var players = await _db.MatchParticipants
            .Where(p => p.MatchId == id)
            .Join(_db.Users, p => p.UserId, u => u.UserId, (p, u) => new
            {
                u.UserId,
                u.FullName,
                u.Level
            })
            .ToListAsync(ct);

        return Ok(new
        {
            match.MatchId,
            match.MatchDate,
            match.StartTime,
            match.EndTime,
            match.Status,
            match.CourtId,
            players
        });
    }

    [HttpGet("pending-invites")]
    public async Task<IActionResult> GetPendingInvites([FromQuery] int userId)
    {
        var invites = await _db.UserLikes
            .Where(l => l.ToUserId == userId && l.Action == "like")
            .Where(l => !_db.UserLikes.Any(my => my.FromUserId == userId && my.ToUserId == l.FromUserId))
            .Join(_db.Users, l => l.FromUserId, u => u.UserId, (l, u) => new {
                u.UserId,
                u.FullName,
                u.AvatarUrl,
                u.Level
            })
            .ToListAsync();

        return Ok(new { success = true, data = invites });
    }

    [HttpGet("{id:int}/messages")]
    public async Task<IActionResult> GetChatMessages(int id)
    {
        var messages = await _db.MatchChat
            .Where(m => m.MatchId == id)
            .Join(_db.Users, m => m.UserId, u => u.UserId, (m, u) => new {
                id = m.MessageId,
                senderId = m.UserId,
                senderName = u.FullName,
                text = m.Message,
                createdAt = m.SentAt
            })
            .OrderBy(m => m.createdAt)
            .ToListAsync();

        return Ok(new { success = true, data = messages });
    }

    [HttpPost("{id:int}/messages")]
    public async Task<IActionResult> SendChatMessage(int id, [FromBody] SendMessageRequestDto dto, [FromServices] IHubContext<MatchHub> hubContext)
    {
        var sender = await _db.Users.FindAsync(dto.UserId);

        var newMessage = new MatchChatMessage
        {
            MatchId = id,
            UserId = dto.UserId,
            Message = dto.Message,
            SentAt = DateTime.UtcNow
        };

        _db.MatchChat.Add(newMessage);
        await _db.SaveChangesAsync();

        var chatData = new
        {
            id = newMessage.MessageId,
            senderId = dto.UserId,
            senderName = sender?.FullName,
            text = dto.Message,
            createdAt = newMessage.SentAt
        };

        await hubContext.Clients.Group($"Match_{id}").SendAsync("ReceiveMessage", chatData);

        return Ok(new { success = true });
    }
}

public class SwipeRequestDto
{
    [JsonPropertyName("fromUserId")]
    public int FromUserId { get; set; }

    [JsonPropertyName("toUserId")]
    public int ToUserId { get; set; }

    [JsonPropertyName("action")]
    public string Action { get; set; } = "like";
}

// BỔ SUNG DTO MỚI CHO LIST TRẬN ĐẤU
public class MyMatchItemDto
{
    public int MatchId { get; set; }
    public string Status { get; set; } = null!;
    public string MatchDate { get; set; } = null!;
    public string Time { get; set; } = null!;
    public string CourtName { get; set; } = null!;
    public List<NearbyPlayerDto> Players { get; set; } = new();
}