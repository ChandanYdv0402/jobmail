# Registers the background sender: runs every 15 minutes, at logon and at 08:00,
# also on battery, and wakes the PC from sleep when Windows allows it.
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$python = Join-Path $here 'runtime\pythonw.exe'
if (-not (Test-Path $python)) { $python = (Get-Command pythonw.exe -ErrorAction Stop).Source }
$action = New-ScheduledTaskAction -Execute $python -Argument "`"$here\jobmail.py`" --worker"
$triggers = @(
  (New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Minutes 15)),
  (New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"),
  (New-ScheduledTaskTrigger -Daily -At 8:00)
)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
  -WakeToRun -ExecutionTimeLimit (New-TimeSpan -Minutes 30) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'JobMail Sender' -Action $action -Trigger $triggers -Settings $settings -Force | Out-Null
Write-Host 'JobMail Sender scheduled. Remove it with: Unregister-ScheduledTask -TaskName "JobMail Sender"'
