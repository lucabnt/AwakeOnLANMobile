# Technical and security notes

How the app protects data and why it behaves as it does. For usage see the [user guide](user-guide.md); for code layout see [development](development.md).

## Architecture

- **Interface:** React Native and TypeScript (`src/`).
- **Native Android code (Kotlin):** wake sending, encrypted storage, backup, widget, Quick Settings tile, automations, status checks and diagnostics. Widget, tile and automations run without starting the React Native interface, so they work with the app closed.
- **C++ module** (`cpp/`, exposed through `specs/NativeModule.ts`): MAC/IP validation and network scans.

Every read and write of the encrypted archives goes through one serial queue (`DeviceStorageAccess.executor`), shared by the interface, widget, tile and automations. Every wake is sent by the same Kotlin code (`WidgetDevice` and `DeviceNetwork`).

Only Android is implemented. On other platforms storage fails explicitly instead of saving data in plaintext.

## Encrypted storage

- Devices are stored as AES-256-GCM ciphertext in `noBackupFilesDir/devices.enc`, with a new random IV for each write. The key lives in the [Android Keystore](https://developer.android.com/privacy-and-security/keystore) and cannot be exported; whether it is hardware-backed depends on the phone.
- Automation rules, tokens and history are in a second archive with its own Keystore key.
- Writes use `AtomicFile`. The interface reports a save as done only after it is written.
- Limits: 1 MiB per archive, 1,000 devices, bounded text fields, WOL password at most 1,024 UTF-8 bytes.
- If an archive cannot be read or decrypted, editing is blocked and the list offers a retry. The app never falls back to an older plaintext file and never creates a new key over an existing archive.
- An old plaintext `files/devices.json` from earlier versions is validated, migrated once and deleted.
- Android's own app backup is disabled. Only the theme preference is stored unencrypted.

Limits: encryption protects data at rest. The running app has to decrypt settings to use them, so a compromised phone can still read them. Deleting the old plaintext file does not guarantee it is unrecoverable from flash storage.

## Portable backup

- `.awol` file: PBKDF2-HMAC-SHA-256 with 600,000 iterations and a 32-byte random salt, then AES-256-GCM with a 12-byte random IV and an authenticated header. Requires Android 8+ (platform PBKDF2).
- Content version 2 holds devices and rules. Version 1 files (devices only) are still accepted; unknown future versions are rejected before anything is written.
- Import checks password and integrity, validates everything, shows a count, then adds the records with new IDs. Imported rules are disabled. Tokens, history, alarms, permissions and the deduplication list are never exported.
- A journal inside the encrypted automation archive lets an import interrupted between the two archives finish with the same IDs at next start.
- Passwords and decrypted data never go to temporary files, preferences, intents or saved Activity state. The backup screen blocks screenshots and autofill. Only `content://` document URIs are accepted.

## Wake packet

- 102 bytes: six `FF` bytes and the MAC repeated 16 times, followed by the optional WOL password as raw UTF-8 bytes. UDP, default port `9`, default destination `255.255.255.255`.
- When Wi-Fi is connected the socket is bound to Wi-Fi, so packets do not leave through mobile data or a VPN that is the default network.
- The packet is not encrypted. The WOL password travels in clear text.

## Status checks and diagnostics

- **TCP:** connect to the status port; a successful connection or "connection refused" means reachable.
- **ICMP:** Android `InetAddress.isReachable`, which tries ICMP and can fall back to TCP echo (port 7). A positive result proves reachability, not which protocol answered.
- Each probe times out after 1.5 seconds. Two equal answers in a row set the state. A short check lasts up to 6 seconds, the check after a wake up to 60 seconds, with a 2-second pause between probes; at most two run at once. Hiding the list cancels them.
- No answer is shown as "Not verified", never as "off".
- Diagnostic durations measure the whole probe operation, not only network round-trip time.

## Network scan

- One scan at a time, at most 1,024 addresses (`/22`), 30 seconds, 16 parallel probes. Cancellation and the deadline keep partial results.
- Ping uses ICMP datagram sockets. If the kernel refuses them, it runs the system `ping` with literal arguments, and kills leftover processes on cancel or timeout.
- TCP connects to port 443 with non-blocking sockets.
- No reverse DNS, so a slow name lookup cannot block cancellation. Hostnames are always empty.
- Subnet detection reads the Wi-Fi network's `LinkProperties`. VPNs and networks without IPv4 are not guessed.

## IP recovery by MAC (Android 7–9)

Android 10+ blocks access to `/proc/net`, including the ARP table ([Android 10 changes](https://developer.android.com/about/versions/10/privacy/changes#proc-net-filesystem)), so the feature is hidden there.

On older versions the app runs a short TCP scan of the Wi-Fi subnet (at most `/22`) to fill the ARP table, then accepts only a single, complete entry for that MAC on the same interface, still present after the scan, on the same network. Hostnames and vendors are never used as evidence. The user confirms before anything changes. This path has not yet been tested on a real Android 7–9 phone.

## Automations

- Schedules use AlarmManager: exact alarms for On time, inexact for Flexible. No JavaScript timer and no permanent foreground service. Receivers hold a short, bounded wake lock.
- Alarms are restored after boot (after first unlock), app update and time or time-zone change.
- Before sending, the engine stores the occurrence as claimed. A crash between claim and send can lose that wake or leave `pending: delivery uncertain`; it is never replayed, to avoid double wakes.
- **Wi-Fi:** a system network callback with an explicit PendingIntent, plus one inside the process. The connection identity is stored in the encrypted archive, so a process restart does not cause a new wake.
- **External events** (`AutomationEventReceiver`, exported on purpose):
  - each rule has a 256-bit random token; the rule ID alone is not enough;
  - the event cannot override MAC, address, port or password: the saved device is always reloaded;
  - at most two events are handled at once; bursts can be dropped;
  - the last 1,000 event IDs are remembered (per device, across rules) to drop duplicates. This is a bounded window, not full replay protection;
  - a wrong token always gets `rejected`, even if the rule is paused;
  - history never stores tokens or caller text.

## Widget and Quick Settings tile

- Widget preferences and the tile store only the device ID. MAC, address and password are read from the encrypted archive at each tap, so a deleted device is never woken.
- Pending intents are explicit and immutable, except the one-shot callback used when pinning a widget, which is checked against a private nonce valid for ten minutes.
- The tile service can only be bound by the system (`BIND_QUICK_SETTINGS_TILE`).
- Device name and send result are visible to the launcher.

## Native input validation

- MAC: exactly six hex bytes, compact or with one consistent separator (`:` or `-`).
- Ports: decimal, 1–65535. Subnet prefix: decimal, 22–32.
- Sockets have a single owner and are closed on every path, including errors.

## Dependencies

Some vulnerable transitive npm packages are replaced with reviewed local versions rather than ignored. CI fails on any known npm vulnerability. Details and removal conditions: [dependency maintenance](../tools/dependencies/README.md).
