# Automations

An automation (a "rule") wakes a saved PC without you tapping anything: at a set time, when the phone connects to a Wi-Fi network, or when another app such as MacroDroid asks for it.

The phone must have been unlocked at least once since it was turned on. After that, rules also run with the screen locked and the app closed.

## Create a rule

Open **Automation → Add automation**. Setup has three steps; **Back**, **Continue** and **Cancel** are always available.

1. **Device:** choose the PC. **Add a device** creates a new one and returns here.
2. **When:** choose the trigger.
   - **Every week**: chosen days at a time (`HH:MM`, phone's local time).
   - **Just once**: a date (`YYYY-MM-DD`) and a time.
   - **Wi-Fi connection**: when the phone connects to a named network. See [Wi-Fi rules](#wi-fi-rules).
   - **From another app**: an event sent by MacroDroid. See [MacroDroid](#macrodroid).

   For time-based rules choose **On time** (needs the *Alarms & reminders* permission; the button to grant it appears here) or **Flexible** (no permission, but Android may delay it a lot, especially with the screen off).
3. **Review:** check, choose whether to enable the rule, optionally turn on result notifications, then **Save automation**.

Examples: for a first test, **Just once** a few minutes from now. For workdays, **Every week**, Monday–Friday, `08:30`. Setting up a rule never sends a wake.

### Advanced options

Optional, in the Review step:

- **Days and time window:** the rule only runs on these days and hours. A window like 22:00–06:00 crosses midnight and belongs to the day it starts. Fill both ends or neither.
- **Required Wi-Fi SSID:** the rule only runs when the phone is on this network. Works with any trigger.
- **Late tolerance** (5–1,440 minutes; default 5 for On time, 60 for Flexible): a scheduled wake that arrives later than this is skipped, not sent.
- **Minimum interval** (1–86,400 seconds, default 60): the shortest time between two wakes from the same rule.

## Turn rules on and off

There are two switches: one per rule, and **Automatic wakes** for all rules. A rule runs only when both are on.

Enabling a rule also turns on **Automatic wakes**, and with it every other enabled rule; the Review step warns about this. Use **Automatic wakes** to pause everything at once. Missed times are not replayed when you resume.

## Follow what happened

Each rule card shows its PC, when it runs, the next wake or why it is paused, and the last attempt.

- **Edit** changes the rule.
- **More → Test wake now** sends a real wake after asking for confirmation. It respects switches, filters and minimum interval.
- **More** also holds the MacroDroid connection and **Delete**.
- **Recent activity** lists the last 100 attempts. Pull down or tap **Refresh** to update.
- **How to use** shows a short explanation in the app.

"Wake packet sent" means the packet left the phone, not that the PC started. Result notifications are off by default; on Android 13+ they need the notification permission.

## Wi-Fi rules

Enter the exact network name (SSID): capitals and spaces count, at most 32 bytes.

Android only tells apps the network name if location is allowed:

- grant **precise location** and keep location services on;
- for rules that must work with the app closed, set location to **Allow all the time** in the app's Android settings (the Review step links there).

If the name cannot be read, or does not match, nothing is sent. The app never records your position.

To avoid repeated wakes, reconnecting to the same network within 5 minutes (or within the rule's minimum interval, if longer) does not trigger again. If the phone connects outside the allowed days or hours, the rule tries again when the window opens, as long as the phone is still on the same network.

## MacroDroid

[MacroDroid](https://www.macrodroid.com/) is an Android automation app. It can wake your PC through this app on any MacroDroid trigger (for example leaving work, an alarm, a button). Tested with MacroDroid 6.0.11 on Android 15; other automation apps are not tested.

1. Create a rule with **From another app**, save it enabled, then tap **More → Connect MacroDroid**. The app shows a **rule ID** and a private **token**.
2. In MacroDroid, create a macro with your trigger and add the action **Send Intent** with:

| Field | Value |
|---|---|
| Target | Broadcast |
| Action | `com.awakeonlanmobile.AUTOMATION_EVENT` |
| Package | `com.awakeonlanmobile` |
| Class | `com.awakeonlanmobile.AutomationEventReceiver` |
| Extra `rule_id` (String) | the rule ID shown by the app |
| Extra `token` (String) | the token shown by the app |
| Extra `event_id` (String) | a new value for each event, e.g. `desk-{system_time_ms}` |

Leave Category as None, Data and MIME type empty, Flags `0`. Set the type of all three extras to **String**.

About `event_id`:

- It lets the app ignore the same event if it arrives twice. Use 1–128 characters: letters, digits, `_ . : -`.
- Each new event needs a new value. `{system_time_ms}` (the current time in milliseconds) does this automatically; use a different prefix for each macro.
- If MacroDroid retries the *same* event, it must reuse the same value. A fixed value means only the first event ever works.

About the token:

- It works like a password for this rule only. Do not put it in screenshots, shared macros or logs.
- **Replace connection token** invalidates the old one immediately. Disabling or deleting the rule also invalidates it; enabling it again creates a new one.
- Tokens are not included in backups: after restoring, connect MacroDroid again.

MacroDroid gets no confirmation back; check **Recent activity** in the app. Apps that send an ordered broadcast receive result code `1` for sent and `0` otherwise, with a short text such as `rejected`, `disabled`, `duplicate` or `skipped: …`.

## Limits

- Nothing runs before the first unlock after the phone starts.
- If you **force-stop** the app from Android settings, Android delivers nothing until you open the app again.
- Battery savers from some phone makers can delay or block rules; exclude the app from battery optimisation if wakes are missed.
- A scheduled wake does not wait for the network. If there is no connection at that moment, the attempt fails and is not retried.
- After a reboot, rules resume once the phone is unlocked. After a clock or time-zone change, future times are recalculated. A time that does not exist because of daylight saving is skipped; a time that occurs twice runs once.

## Troubleshooting

| Problem | What to check |
|---|---|
| Rule card says paused | **Automatic wakes** is off, or an On time rule lacks the *Alarms & reminders* permission (tap **Allow alarms**). Reopen the app after changing Android settings. |
| Scheduled wake arrived late or was skipped | Flexible rules can be delayed; use On time. A wake later than the late tolerance is skipped. Check battery optimisation. |
| Wi-Fi rule never runs | Precise location granted, location services on, "Allow all the time" for background use; SSID typed exactly; allowed days/hours. |
| MacroDroid: `rejected` | Wrong rule ID or token, or the token was replaced. Copy them again from **More → Connect MacroDroid**. |
| MacroDroid: only the first event works | `event_id` is fixed. Use a value that changes, such as `desk-{system_time_ms}`. |
| `Skipped: too soon after the previous attempt` | Minimum interval not elapsed. |
