namespace PickMeet.Api.Models;

public class User
{
    public int UserId { get; set; }
    public string FullName { get; set; } = null!;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? AvatarUrl { get; set; }
    
    // Bổ sung phục vụ bộ lọc ghép kèo
    public string? Gender { get; set; } 
    public DateTime? DateOfBirth { get; set; } 
    
    /// <summary>
    /// Comma-separated list of interests/sports, e.g. "pickleball,badminton".
    /// </summary>
    public string? Interests { get; set; }
    public string? Level { get; set; }
    
    // Đồng nhất sử dụng double cho tọa độ
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    
    public bool? IsLookingForMatch { get; set; }
    public string? Status { get; set; }
    public int? RoleId { get; set; }
    public string? PasswordHash { get; set; }
    public DateTime? CreatedAt { get; set; }
}

public class UserAvailability
{
    public int AvailabilityId { get; set; }
    public int UserId { get; set; }
    public string? DayOfWeek { get; set; }
    public TimeSpan? StartTime { get; set; }
    public TimeSpan? EndTime { get; set; }
}

public class UserRanking
{
    public int RankingId { get; set; }
    public int UserId { get; set; }
    public string? Region { get; set; }
    public string? Level { get; set; }
    public int? Points { get; set; }
}

public class MatchRequest
{
    public int RequestId { get; set; }
    public int? UserId { get; set; }
    
    // Bổ sung các tiêu chí TÌM KIẾM của người dùng
    public string? PreferredGender { get; set; } 
    public int? MinAge { get; set; }
    public int? MaxAge { get; set; }
    
    public string? PreferredLevel { get; set; }
    public int? MaxDistanceKm { get; set; }
    public DateTime? PreferredTime { get; set; }
    public string? Status { get; set; }
    public DateTime? CreatedAt { get; set; }
    public int? MatchId { get; set; }
}

public class Match
{
    public int MatchId { get; set; }
    public int HostUserId { get; set; }
    public int? CourtId { get; set; }
    public DateTime? MatchDate { get; set; }
    public TimeSpan? StartTime { get; set; }
    public TimeSpan? EndTime { get; set; }
    public int? RequiredPlayers { get; set; }
    public string? LevelMin { get; set; }
    public string? LevelMax { get; set; }
    public string? Status { get; set; } // VD: "Matching", "Booked", "Completed", "Cancelled"
    public DateTime? CreatedAt { get; set; }
}

public class MatchParticipant
{
    public int Id { get; set; }
    public int MatchId { get; set; }
    public int UserId { get; set; }
    public string? Role { get; set; } // VD: "Host", "Player"
    public DateTime? JoinTime { get; set; }
}

public class MatchChatMessage
{
    public int MessageId { get; set; }
    public int MatchId { get; set; }
    public int UserId { get; set; }
    public string? Message { get; set; }
    public DateTime? SentAt { get; set; }
}

public class Court
{
    public int CourtId { get; set; }
    public string? CourtName { get; set; }
    public string? Address { get; set; }
    
    // Đã chuyển thành double để đồng bộ với User
    public double? Lat { get; set; }
    public double? Lng { get; set; }
}

public class CourtSchedule
{
    public int ScheduleId { get; set; }
    public int CourtId { get; set; }
    public DateTime? Date { get; set; }
    public TimeSpan? StartTime { get; set; }
    public TimeSpan? EndTime { get; set; }
    public bool? IsAvailable { get; set; }
}

public class CourtBooking
{
    public int BookingId { get; set; }
    public int UserId { get; set; }
    public int CourtId { get; set; }
    public int? MatchId { get; set; }
    public DateTime? BookingDate { get; set; }
    public TimeSpan? StartTime { get; set; }
    public TimeSpan? EndTime { get; set; }
}

public class UserRecommendation
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string? ReferenceType { get; set; }
    public int? RecommendedItemId { get; set; }
    public string? ItemType { get; set; }
    public DateTime? CreatedAt { get; set; }
}

/// <summary>
/// Stores swipe actions (like/skip) for Tinder-style matching.
/// </summary>
public class UserLike
{
    public int LikeId { get; set; }
    public int FromUserId { get; set; }
    public int ToUserId { get; set; }
    public string Action { get; set; } = null!; // "like" | "skip"
    public DateTime CreatedAt { get; set; }
}