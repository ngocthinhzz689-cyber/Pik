namespace PickMeet.Api.DTOs;

public class UpdateLocationRequestDto
{
    public double Latitude { get; set; }
    public double Longitude { get; set; }
}

public class UserProfileResponseDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = null!;
    public string? Email { get; set; }
    public string? Level { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public bool? IsLookingForMatch { get; set; }
}

public class FindOpponentRequestDto
{
    public int UserId { get; set; }
    public DateTime PreferredTime { get; set; }
    public int DurationMinutes { get; set; } = 60;
}

public class MatchStatusResponseDto
{
    public int MatchId { get; set; }
    public string Status { get; set; } = null!;
    public DateTime? MatchDate { get; set; }
    public TimeSpan? StartTime { get; set; }
    public TimeSpan? EndTime { get; set; }
    public int? CourtId { get; set; }
    public string? CourtName { get; set; }
    public List<int> PlayerIds { get; set; } = new();
}

public class NearbyCourtResponseDto
{
    public int CourtId { get; set; }
    public string? CourtName { get; set; }
    public string? Address { get; set; }
    public double DistanceKm { get; set; }
}

public class CourtDto
{
    public string? CourtName { get; set; }
    public string? Address { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
}

public class BookCourtRequestDto
{
    public int UserId { get; set; }
    public int MatchId { get; set; }
    public DateTime BookingDate { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
}

public class SendMessageRequestDto
{
    public int UserId { get; set; }
    public string Message { get; set; } = null!;
}

public class FindMatchFilterDto
{
    public string? PreferredGender { get; set; } // "Male", "Female", etc.
    public int? MinAge { get; set; }
    public int? MaxAge { get; set; }
    public string? PreferredLevel { get; set; } // "2.0", "3.5", "5.0", v.v.
}

public class NearbyPlayerDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = null!;
    public string? AvatarUrl { get; set; }
    public string? Level { get; set; }
    public string? Gender { get; set; }
    public DateTime? DateOfBirth { get; set; }
}

public class MyMatchItemDto
{
    public int MatchId { get; set; }
    public string Status { get; set; } = null!;
    public string MatchDate { get; set; } = null!;
    public string Time { get; set; } = null!;
    public string CourtName { get; set; } = null!;
    // Danh sách những người cùng tham gia trận đấu (để hiển thị avatar/tên)
    public List<NearbyPlayerDto> Players { get; set; } = new();
}

