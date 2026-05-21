using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using PickMeet.Api.Data;
using PickMeet.Api.Models;
using PickMeet.Api.Hubs; // Import Hub của bạn

namespace PickMeet.Api.Services;

public interface IChatService
{
    Task<MatchChatMessage> SendMessageAsync(int matchId, int userId, string message, CancellationToken ct = default);
    Task<IReadOnlyList<MatchChatMessage>> GetChatHistoryAsync(int matchId, CancellationToken ct = default);
}

public class ChatService : IChatService
{
    private readonly AppDbContext _db;
    private readonly IHubContext<MatchHub> _hubContext; // Inject HubContext

    // Cập nhật Constructor để nhận IHubContext
    public ChatService(AppDbContext db, IHubContext<MatchHub> hubContext)
    {
        _db = db;
        _hubContext = hubContext;
    }

    public async Task<MatchChatMessage> SendMessageAsync(int matchId, int userId, string message, CancellationToken ct = default)
    {
        var isParticipant = await _db.MatchParticipants
            .AnyAsync(p => p.MatchId == matchId && p.UserId == userId, ct);

        if (!isParticipant)
            throw new InvalidOperationException("User is not a participant of this match");

        var msg = new MatchChatMessage
        {
            MatchId = matchId,
            UserId = userId,
            Message = message,
            SentAt = DateTime.UtcNow
        };

        _db.MatchChat.Add(msg);
        await _db.SaveChangesAsync(ct);

        // Bắn SignalR realtime về cho các user trong Group "Match_{matchId}" đúng với cấu hình trong MatchHub.cs của bạn
        await _hubContext.Clients.Group($"Match_{matchId}").SendAsync("ReceiveMessage", new
        {
            msg.MessageId,
            msg.MatchId,
            msg.UserId,
            msg.Message,
            msg.SentAt
        }, ct);

        return msg;
    }

    public async Task<IReadOnlyList<MatchChatMessage>> GetChatHistoryAsync(int matchId, CancellationToken ct = default)
    {
        var list = await _db.MatchChat
            .Where(m => m.MatchId == matchId)
            .OrderBy(m => m.SentAt)
            .ToListAsync(ct);

        return list;
    }
}