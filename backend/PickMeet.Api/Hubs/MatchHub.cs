using Microsoft.AspNetCore.SignalR;
using System.Text.RegularExpressions;
namespace PickMeet.Api.Hubs;

public class MatchHub : Hub
{
    // Hàm này để App Mobile đăng ký ID của mình khi vừa mở App
    // Giúp Server biết ai đang online để gửi đúng người
    public async Task JoinUserGroup(int userId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"User_{userId}");
    }

    public async Task JoinMatchGroup(int matchId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"Match_{matchId}");
    }
}
