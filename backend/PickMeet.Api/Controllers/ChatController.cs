using Microsoft.AspNetCore.Mvc;
using PickMeet.Api.DTOs;
using PickMeet.Api.Services;

namespace PickMeet.Api.Controllers;

[ApiController]
[Route("api/match/{matchId:int}/[controller]")]
public class ChatController : ControllerBase
{
    private readonly IChatService _chatService;

    public ChatController(IChatService chatService)
    {
        _chatService = chatService;
    }

    [HttpPost]
    public async Task<IActionResult> SendMessage(int matchId, [FromBody] SendMessageRequestDto dto, CancellationToken ct)
    {
        var msg = await _chatService.SendMessageAsync(matchId, dto.UserId, dto.Message, ct);
        return Ok(new
        {
            msg.MessageId,
            msg.MatchId,
            msg.UserId,
            msg.Message,
            msg.SentAt
        });
    }

    [HttpGet]
    public async Task<IActionResult> GetHistory(int matchId, CancellationToken ct)
    {
        var list = await _chatService.GetChatHistoryAsync(matchId, ct);
        return Ok(list.Select(m => new
        {
            m.MessageId,
            m.UserId,
            m.Message,
            m.SentAt
        }));
    }
}