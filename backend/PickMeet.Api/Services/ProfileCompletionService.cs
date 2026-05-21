using PickMeet.Api.Models;

namespace PickMeet.Api.Services;

public interface IProfileCompletionService
{
    bool IsProfileComplete(User user);
}

public class ProfileCompletionService : IProfileCompletionService
{
    public bool IsProfileComplete(User user)
    {
        var hasAvatar = !string.IsNullOrWhiteSpace(user.AvatarUrl);

        var hasLocation = user.Latitude.HasValue && user.Longitude.HasValue;

        var hasInterests = !string.IsNullOrWhiteSpace(user.Interests) &&
                           user.Interests!
                               .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                               .Any();

        return hasAvatar && hasLocation && hasInterests;
    }
}

