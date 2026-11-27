# Fills the 4 databases with test data. Docker must be running.
$root = $PSScriptRoot
$container = "quiz-postgres"

function Run-Sql($db, $file) {
    Write-Host "==> $file  (database $db)" -ForegroundColor Cyan
    # docker cp copies the file as-is (no encoding problem with accents).
    docker cp "$root\seed\$file" "${container}:/tmp/$file"
    # ON_ERROR_STOP = stop at the first SQL error instead of continuing.
    docker exec $container psql -U admin -d $db -v ON_ERROR_STOP=1 -f "/tmp/$file"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAILED on $file" -ForegroundColor Red
        exit 1
    }
}

# The ORDER matters: 04 reads a file created by 03.
Run-Sql "authdb"     "01_users.sql"
Run-Sql "documentdb" "02_documents.sql"
Run-Sql "quizdb"     "03_quizzes.sql"
Run-Sql "attemptdb"  "04_attempts.sql"

Write-Host "Seed complete." -ForegroundColor Green