#!/usr/bin/env python3
"""Сенсор на Raspberry Pi для практикуму ТБЗЗ, пост 4.

Кілька разів на хвилину слухає один канал і записує рівень ЛИШЕ вашої точки доступу.
Нічого не передає (пасивне сканування). Чужі мережі у файл не потрапляють.
Потрібні Python 3 та програма iw, інших бібліотек немає.

  sudo python3 sensor.py --bssid 02:11:22:33:44:55 --freq 2437
"""
import argparse, os, re, subprocess, sys, time


def level(text, bssid):
    """Рівень точки bssid у дБм за виводом `iw scan` або None, якщо її не чути."""
    for block in re.split(r"(?m)^(?=BSS [0-9a-f]{2}:)", text):
        m = re.match(r"BSS ([0-9a-f:]{17})", block)
        if m and m.group(1) == bssid:
            s = re.search(r"signal: (-?\d+(?:\.\d+)?) dBm", block)
            return float(s.group(1)) if s else None
    return None


def main():
    p = argparse.ArgumentParser(description="Сенсор рівня власної точки доступу")
    p.add_argument("--bssid", required=True, help="BSSID своєї точки з наклейки")
    p.add_argument("--freq", required=True, type=int, help="центральна частота каналу, МГц: 2412, 2437, 2462")
    p.add_argument("--iface", default="wlan0")
    p.add_argument("--seconds", type=int, default=600, help="тривалість запису, типово 600")
    p.add_argument("--step", type=float, default=5, help="крок вимірювань у секундах, типово 5")
    p.add_argument("--out", default="pi.csv")
    a = p.parse_args()
    bssid = a.bssid.lower().replace("-", ":")
    if not re.fullmatch(r"([0-9a-f]{2}:){5}[0-9a-f]{2}", bssid):
        sys.exit("BSSID має вигляд 02:11:22:33:44:55")
    if a.step < 1 or a.seconds < a.step:
        sys.exit("Крок має бути не меншим за 1 с, а тривалість не меншою за крок")
    if os.geteuid():
        sys.exit("Запустіть із sudo: сканування потребує прав адміністратора")
    cmd = ["iw", "dev", a.iface, "scan", "freq", str(a.freq), "flush", "passive"]
    try:
        test = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
    except FileNotFoundError:
        sys.exit("Немає програми iw. Установіть: sudo apt install iw")
    except subprocess.TimeoutExpired:
        sys.exit("Адаптер не відповідає")
    if test.returncode and "busy" not in test.stderr.lower():
        sys.exit("iw: " + test.stderr.strip())

    start, n, lost = time.monotonic(), 0, 0
    print("Запис у", a.out, "- зупинити раніше: Ctrl+C")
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
                # порожнє поле означає «точку не почуто», а не нульовий рівень
                f.write(f"{t:.1f},{'' if x is None else format(x, '.1f')}\n")
                f.flush()
                print(f"{int(t // 60)}:{int(t % 60):02d}  {'не чути' if x is None else format(x, '.0f') + ' дБм'}")
                time.sleep(max(0, a.step - (time.monotonic() - start - t)))
        except KeyboardInterrupt:
            print()
    if os.environ.get("SUDO_UID"):
        os.chown(a.out, int(os.environ["SUDO_UID"]), int(os.environ["SUDO_GID"]))
    print(f"Вимірювань: {n}, без точки: {lost}. Файл: {a.out}")


if __name__ == "__main__":
    main()
