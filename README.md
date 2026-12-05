# AwakeOnLANMobile

Android app that turns on a PC over the network with Wake-on-LAN (WOL): it sends a special UDP packet, the "magic packet", that a compatible network adapter recognises.

Wake a PC from the app, a home-screen widget or a Quick Settings tile, or automatically on a schedule, when the phone joins a Wi-Fi network, or from another app such as MacroDroid. Saved devices are encrypted on the phone. No account, ads or cloud.

Android 7 or newer. iOS is not supported.

## Install

Download the APK from [Releases](https://github.com/lucabnt/AwakeOnLANMobile/releases). For most recent phones choose **arm64-v8a**.

This fork is signed with its own key, so it cannot update a copy installed from somewhere else. Uninstalling deletes saved devices: export a backup first (menu ☰ → **Encrypted backup**).

## First steps

1. On the PC, enable Wake-on-LAN in the firmware (BIOS/UEFI) and in the network adapter settings.
2. In the app, tap **+** in **Device List**. Enter the PC's MAC address and, as IP address, your network's broadcast address, for example `192.168.1.255` for a `192.168.1.x` network.
3. Tap **Wake**. The message only confirms that the packet left the phone, not that the PC started.

If the PC does not wake, see [Troubleshooting](docs/user-guide.md#troubleshooting).

## What it can do

| Feature | Where to read more |
|---|---|
| Wake button, widget, Quick Settings tile | [User guide](docs/user-guide.md#wake-a-pc) |
| PC status (reachable / not verified) and diagnostics | [User guide](docs/user-guide.md#check-whether-the-pc-is-on) |
| Find hosts on the network (Scan Hosts) | [User guide](docs/user-guide.md#find-devices-on-the-network) |
| Encrypted backup and restore | [User guide](docs/user-guide.md#back-up-and-move-to-another-phone) |
| Automations: schedule, Wi-Fi, MacroDroid | [Automation guide](docs/automation.md) |
| What data the app keeps and sends | [Privacy](PRIVACY.md) |

## Documentation

- [User guide](docs/user-guide.md): setup, every feature, troubleshooting.
- [Automation guide](docs/automation.md): scheduled, Wi-Fi and MacroDroid rules.
- [Development](docs/development.md): build, tests, where the code lives.
- [Technical and security notes](docs/technical-notes.md): how storage, backup and networking work.
- [Releasing](docs/RELEASING.md): signing and publishing a version (maintainers).
- [Release notes](docs/releases/): what changed in each version.

## License and credits

[GPLv3](LICENSE). Maintained by [lucabnt](https://github.com/lucabnt). Based on [nellogan/AwakeOnLANMobile](https://github.com/nellogan/AwakeOnLANMobile); networking code from nellogan's [AwakeOnLAN](https://github.com/nellogan/awakeonlan) and [NetScan](https://github.com/nellogan/netscan).
