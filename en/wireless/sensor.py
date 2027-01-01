#!/usr/bin/env python3
"""Sensor on a Raspberry Pi for the Wireless Labs practical work, post 4.

Several times a minute it listens to one channel and records the level of YOUR access point ONLY.
It transmits nothing (passive scanning). Other networks do not get into the file.
Python 3 and the iw program are needed, no other libraries.

  sudo python3 sensor.py --bssid 02:11:22:33:44:55 --freq 2437
"""
import argparse, os, re, subprocess, sys, time


def level(text, bssid):
    """Level of the access point bssid in dBm from the output of `iw scan`, or None if it is not heard."""
    for block in re.split(r"(?m)^(?=BSS [0-9a-f]{2}:)", text):
        m = re.match(r"BSS ([0-9a-f:]{17})", block)
        if m and m.group(1) == bssid:
            s = re.search(r"signal: (-?\d+(?:\.\d+)?) dBm", block)
            return float(s.group(1)) if s else None
    return None


def main():
    p = argparse.ArgumentParser(description="Level sensor for your own access point")
    p.add_argument("--bssid", required=True, help="BSSID of your access point from the sticker")
    p.add_argument("--freq", required=True, type=int, help="center frequency of the channel, MHz: 2412, 2437, 2462")
    p.add_argument("--iface", default="wlan0")
    p.add_argument("--seconds", type=int, default=600, help="recording duration, 600 by default")
    p.add_argument("--step", type=float, default=5, help="measurement step in seconds, 5 by default")
    p.add_argument("--out", default="pi.csv")
    a = p.parse_args()
    bssid = a.bssid.lower().replace("-", ":")
    if not re.fullmatch(r"([0-9a-f]{2}:){5}[0-9a-f]{2}", bssid):
        sys.exit("The BSSID looks like 02:11:22:33:44:55")
    if a.step < 1 or a.seconds < a.step:
        sys.exit("The step must be at least 1 s, and the duration at least one step")
    if os.geteuid():
        sys.exit("Run with sudo: scanning needs administrator rights")
    cmd = ["iw", "dev", a.iface, "scan", "freq", str(a.freq), "flush", "passive"]
    try:
        test = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
    except FileNotFoundError:
        sys.exit("The iw program is missing. Install it: sudo apt install iw")
    except subprocess.TimeoutExpired:
        sys.exit("The adapter does not respond")
    if test.returncode and "busy" not in test.stderr.lower():
        sys.exit("iw: " + test.stderr.strip())

    start, n, lost = time.monotonic(), 0, 0
    print("Writing to", a.out, "- to stop earlier: Ctrl+C")
    with open(a.out, "w", encoding="utf-8") as f:
        f.write("# tbzz-sensor 1\nt_s,level_dbm\n")
        try:
            while (t := time.monotonic() - start) < a.seconds:
                try:
                    r = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
                    x = level(r.stdout, bssid) if r.returncode == 0 else None
                except subprocess.TimeoutExpired:
                    x = None
                n += 1
                lost += x is None
                # an empty field means "the access point was not heard", not a zero level
                f.write(f"{t:.1f},{'' if x is None else format(x, '.1f')}\n")
                f.flush()
                print(f"{int(t // 60)}:{int(t % 60):02d}  {'not heard' if x is None else format(x, '.0f') + ' dBm'}")
                time.sleep(max(0, a.step - (time.monotonic() - start - t)))
        except KeyboardInterrupt:
            print()
    if os.environ.get("SUDO_UID"):
        os.chown(a.out, int(os.environ["SUDO_UID"]), int(os.environ["SUDO_GID"]))
    print(f"Measurements: {n}, without the access point: {lost}. File: {a.out}")


if __name__ == "__main__":
    main()
