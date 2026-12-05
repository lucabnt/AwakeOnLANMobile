# User guide

How to set up a PC and use every feature of AwakeOnLANMobile. Automations have their own [guide](automation.md).

## Prepare the PC

1. Enable Wake-on-LAN in the PC firmware (BIOS/UEFI). The option is often called "Wake on LAN", "Power on by PCI-E" or similar.
2. In the operating system, enable it on the network adapter too (on Windows: Device Manager → adapter → Power Management / Advanced).
3. Note the adapter's MAC address, six pairs of hexadecimal digits such as `AA:BB:CC:DD:EE:FF`.

Wake-on-LAN works inside the local network. Packets are not encrypted: use the app on a network you trust, or through a VPN to it.

## Add a device

Tap **+** at the bottom right of **Device List**.

| Field | What to enter |
|---|---|
| Name | Optional. Shown on widgets, tiles and notifications: avoid sensitive names. |
| MAC Address | Required. Separators `:` or `-`, or none. |
| IP Address | Where to send the packet. Best choice: your network's broadcast address, e.g. `192.168.1.255` on a `192.168.1.x` network. Empty means `255.255.255.255`. IPv6 is accepted. |
| Port | UDP port. Empty means `9`. |
| Password | Optional WOL "SecureOn" password, only if the network adapter requires one. It is not your Windows or Linux password and is sent unencrypted. |
| Status IP | The PC's real address, used to check whether it is on. Needed when IP Address is a broadcast address. |
| Status TCP port / Status method | How to check the PC: connect to a TCP port (default `443`) or use ICMP (ping). See [below](#check-whether-the-pc-is-on). |

Saved devices are encrypted on the phone.

## Wake a PC

- **App:** tap **Wake** on the device. A short message confirms that the packet was sent, not that the PC started.
- **Widget:** in Device List tap **More → Add widget**, or add **Wake-on-LAN** from the launcher's widget list. Each widget wakes one PC; use **Choose device** on the widget to change it.
- **Quick Settings tile:** tap **More → Use for Quick Settings**. If Android does not offer to add it, edit the Quick Settings panel and add **Wake PC** yourself. There is one tile, for one PC.

Widget and tile need the phone to be unlocked. When the phone is on Wi-Fi, every wake is sent over Wi-Fi, even if mobile data or a VPN is active.

## Check whether the PC is on

Each device row shows a small status indicator. The app checks when you open the list or return to it, and for up to 60 seconds after you tap Wake. Checks stop when the list is hidden.

- **Reachable:** the PC answered twice in a row.
- **Not verified:** no answer. This does **not** mean the PC is off: it may be booting, or blocking the check.

Tap **Status** for details. There you can also:

- **Run ten probes:** ten checks in a row, with the duration of each and the share of missed answers.
- **Find changed IP by MAC** (Android 7–9 only, under **Advanced diagnostics → Older Android options**): looks for the PC's new IP address on the Wi-Fi network and asks before changing the device. Android 10 and newer do not allow this, so the option is hidden.

How to set up the check (Edit the device):

- If **IP Address** is a broadcast address, set **Status IP** to the PC's real address. Broadcast and multicast addresses and addresses ending in `.255` cannot be checked.
- **TCP** (default): set **Status TCP port** to a service that runs on the PC, for example `3389` for Remote Desktop or `22` for SSH. A "connection refused" reply also counts as reachable.
- **ICMP**: uses ping, and falls back to a TCP echo when ping is not available. Firewalls often block ping; choose TCP if the PC never shows Reachable.

## Find devices on the network

Open **Scan Hosts**.

1. Tap **Use current Wi-Fi subnet**, or type an IPv4 address or a subnet from `/22` to `/32` (for example `192.168.1.0/24`).
2. Choose **Ping** or **TCP Connect** (port 443) then tap **Scan**.
3. Tap **Add device** on a result: the form opens with the addresses filled in. You still need to enter the MAC address, which a scan cannot find.

A scan covers at most 1,024 addresses and lasts at most 30 seconds. **Cancel scan** and the time limit keep the results found so far. A device missing from the results may still be on. Only scan networks you own or are allowed to test.

## Back up and move to another phone

Open the menu (☰, top right) → **Encrypted backup** (Android 8 or newer).

- **Export:** choose a password of 12–256 characters, then where to save the `.awol` file. The password cannot be recovered.
- **Import:** pick the file and enter the password. Devices and automations are **added** to the existing ones, never replaced; importing twice creates duplicates. Imported automations start disabled, and MacroDroid connections must be set up again.

A backup works on any phone or installation. Uninstalling the app deletes its data and encryption key, so export first.

## Appearance

Switch between light and dark theme from the menu (**Toggle Light Mode** / **Toggle Dark Mode**).

## Troubleshooting

| Problem | What to check |
|---|---|
| The PC does not wake | Wake-on-LAN enabled in firmware **and** adapter; correct MAC; IP Address set to your network's broadcast (e.g. `192.168.1.255`) rather than empty; phone on the same network or VPN. Some PCs only wake from sleep, not from full shutdown, or need "fast startup" disabled on Windows. |
| Status always says Not verified | Set Status IP to the PC's real address; switch to TCP with a port that is open on the PC; check the PC firewall. |
| Widget or tile does nothing | Unlock the phone. If the device was deleted, choose another one. |
| Update refused when installing the APK | The installed copy was signed with a different key. Export a backup, uninstall, install, import. |
| Backup menu missing or import fails | Backup needs Android 8+. Import fails with a wrong password or a damaged file; nothing is changed in that case. |
| Scan stops with partial results | The 30-second limit was reached. Scan a smaller subnet or use TCP Connect. |
| Automation problems | See [Automation troubleshooting](automation.md#troubleshooting). |
