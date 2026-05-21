$connectionString = "Server=DESKTOP-QDMFRCN;Database=pick_meet;Trusted_Connection=True;TrustServerCertificate=True"
$sql = "
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Courts' and xtype='U')
BEGIN
    CREATE TABLE Courts (
        CourtId INT IDENTITY(1,1) PRIMARY KEY,
        CourtName NVARCHAR(MAX),
        Address NVARCHAR(MAX),
        Lat FLOAT,
        Lng FLOAT
    )
    PRINT 'Table Courts created successfully!'
END
ELSE
BEGIN
    PRINT 'Table Courts already exists.'
END
"
$connection = New-Object System.Data.SqlClient.SqlConnection($connectionString)
$command = New-Object System.Data.SqlClient.SqlCommand($sql, $connection)

try {
    $connection.Open()
    $result = $command.ExecuteNonQuery()
    Write-Host "Success executing SQL query."
} catch {
    Write-Host "Error: $_"
} finally {
    $connection.Close()
}
