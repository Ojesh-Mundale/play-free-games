import json
import os
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "frontend" / "public"
OG_DIR = PUBLIC / "og"
OG_GAMES = OG_DIR / "games"
OG_CATS = OG_DIR / "category"
OG_GUIDES = OG_DIR / "guides"

for d in (PUBLIC, OG_DIR, OG_GAMES, OG_CATS, OG_GUIDES):
    d.mkdir(parents=True, exist_ok=True)

BOLD_FONT_PATH = str(PUBLIC / "bold.ttf")
REG_FONT_PATH = str(PUBLIC / "regular.ttf")

INK = "#25221F"
PAPER = "#F7F5F0"
YELLOW = "#FFDA57"
MINT = "#A1EDCF"
LAVENDER = "#D4C0FF"
CORAL = "#FF786B"
SKY = "#82BFFF"
WHITE = "#FFFDF6"

GENRE_NAMES = ["Arcade", "Action", "Puzzle", "Skill", "Strategy"]
GENRE_COLORS = ["#CFC0FF", "#FFB8A8", "#AFDAFA", "#FFE182", "#B4EBC7"]

GAME_ACCENTS = [
    "#CFC0FF", "#FFC5A8", "#AFDAFA", "#FFDD78", "#B4EBC7", "#FFD09B",
    "#BADFF4", "#F8B6C7", "#C5B4EE", "#AFE4CE", "#FFBA98", "#B5D6FF",
    "#FFCF83", "#C1BEFB", "#F5B4BC", "#9CE1DF", "#FFE392", "#C2CCFD",
    "#F5AE9B", "#B7E9C5", "#B9D7FF", "#F9D6A5", "#C9F0E4", "#FFD1B3",
    "#F7B7C8", "#D4C5FF", "#FFB9C9", "#BDE3FF", "#B8EBD0", "#FFE1A8",
    "#C5ECC0", "#B8D4FF", "#E5C8FF", "#A8EDE5", "#FFCCA8", "#B8F5DC",
    "#F2D9B6", "#FFCF9C", "#A8E5FF", "#FFC7C2", "#D0DCFF", "#E8D0B8",
    "#C7F4D8", "#BFE8FF", "#FFE4A3", "#FFD6B8", "#D6C9FF", "#C4F0F7",
    "#FFD4EA", "#D8C8FF", "#BCE3FF", "#C5F2DC", "#FFF0B3", "#B9F0CC",
    "#FFD4B8", "#C8C2F8", "#BAE8D4", "#FFD8BE",
    "#A8E6CF", "#B8F0C8", "#B5D8FF", "#C4F2CB", "#A6E4FF", "#FFD2B8", "#FFE3A3",
    "#9EF0D0", "#FFB5A7", "#FFC98A",
]


def load_font(path, size):
    return ImageFont.truetype(path, size)


def draw_round_box(draw, xy, radius, fill, outline=INK, width=4, shadow_offset=0):
    x0, y0, x1, y1 = xy
    if shadow_offset:
        draw.rounded_rectangle(
            [x0 + shadow_offset, y0 + shadow_offset, x1 + shadow_offset, y1 + shadow_offset],
            radius=radius,
            fill=INK,
        )
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=fill, outline=outline, width=width)


def wrap_lines(draw, text, font, max_width):
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if draw.textlength(trial, font=font) <= max_width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_brand_icon(draw, x, y, size):
    # Neobrutalist mini gamepad icon
    draw_round_box(draw, [x, y, x + size, y + size], int(size * 0.22), YELLOW, INK, width=max(2, size // 16), shadow_offset=max(2, size // 16))
    cx, cy = x + size * 0.5, y + size * 0.5
    bw, bh = size * 0.68, size * 0.44
    draw.rounded_rectangle(
        [cx - bw * 0.5, cy - bh * 0.5, cx + bw * 0.5, cy + bh * 0.5],
        radius=int(bh * 0.35),
        fill=WHITE,
        outline=INK,
        width=max(2, size // 18),
    )
    # D-pad
    dx, dy = cx - bw * 0.22, cy
    arm = size * 0.09
    thick = max(2, size // 16)
    draw.line([dx - arm, dy, dx + arm, dy], fill=INK, width=thick)
    draw.line([dx, dy - arm, dx, dy + arm], fill=INK, width=thick)
    # Action dots
    r = max(2, size * 0.055)
    draw.ellipse([cx + bw * 0.16 - r, cy - size * 0.06 - r, cx + bw * 0.16 + r, cy - size * 0.06 + r], fill=CORAL, outline=INK, width=1)
    draw.ellipse([cx + bw * 0.28 - r, cy + size * 0.06 - r, cx + bw * 0.28 + r, cy + size * 0.06 + r], fill=MINT, outline=INK, width=1)


def render_og_card(out_path, title, subtitle, badges, accent_color=MINT, footer_tag="NO DOWNLOADS  •  NO LOGIN  •  INSTANT PLAY"):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    draw = ImageDraw.Draw(img)

    # Subtle dot matrix background
    for gx in range(30, W, 42):
        for gy in range(30, H, 42):
            draw.ellipse([gx - 1.5, gy - 1.5, gx + 1.5, gy + 1.5], fill="#DFDBD2")

    # Outer main card
    draw_round_box(draw, [44, 42, W - 52, H - 50], 26, WHITE, INK, width=5, shadow_offset=12)

    # Top accent header band inside card
    draw.rounded_rectangle([46, 44, W - 54, 152], radius=24, fill=accent_color)
    draw.rectangle([46, 120, W - 54, 154], fill=accent_color)
    draw.line([46, 154, W - 54, 154], fill=INK, width=4)

    # Brand mark + site name
    draw_brand_icon(draw, 80, 68, 60)
    f_brand = load_font(BOLD_FONT_PATH, 32)
    f_domain = load_font(BOLD_FONT_PATH, 24)
    draw.text((156, 78), "PlayFree Games", fill=INK, font=f_brand)

    # Domain pill on top right
    dom_text = "play-free.games"
    dom_w = int(draw.textlength(dom_text, font=f_domain)) + 36
    draw_round_box(draw, [W - 86 - dom_w, 72, W - 86, 124], 14, YELLOW, INK, width=3, shadow_offset=4)
    draw.text((W - 86 - dom_w + 18, 84), dom_text, fill=INK, font=f_domain)

    # Right decorative visual block
    art_x0, art_y0, art_x1, art_y1 = 835, 192, W - 90, 492
    draw_round_box(draw, [art_x0, art_y0, art_x1, art_y1], 22, accent_color, INK, width=4, shadow_offset=8)
    # Inner playful Neobrutalist shapes inside artwork card
    cx, cy = (art_x0 + art_x1) // 2, (art_y0 + art_y1) // 2
    draw.ellipse([cx - 88, cy - 88, cx + 88, cy + 88], fill=YELLOW, outline=INK, width=4)
    draw_brand_icon(draw, cx - 52, cy - 52, 104)

    # Badges row
    f_badge = load_font(BOLD_FONT_PATH, 21)
    bx = 84
    by = 198
    badge_fills = [MINT, YELLOW, LAVENDER, SKY]
    for idx, btext in enumerate(badges[:3]):
        bw = int(draw.textlength(btext, font=f_badge)) + 30
        fill = badge_fills[idx % len(badge_fills)]
        draw_round_box(draw, [bx, by, bx + bw, by + 44], 11, fill, INK, width=3, shadow_offset=3)
        draw.text((bx + 15, by + 10), btext, fill=INK, font=f_badge)
        bx += bw + 14

    # Title
    max_tw = 710
    title_size = 58 if len(title) <= 20 else 48 if len(title) <= 34 else 40
    f_title = load_font(BOLD_FONT_PATH, title_size)
    t_lines = wrap_lines(draw, title, f_title, max_tw)[:3]
    ty = 266
    for ln in t_lines:
        draw.text((84, ty), ln, fill=INK, font=f_title)
        ty += int(title_size * 1.15)

    # Subtitle
    f_sub = load_font(REG_FONT_PATH, 25)
    s_lines = wrap_lines(draw, subtitle, f_sub, max_tw)[:2]
    sy = max(ty + 10, 398)
    for ln in s_lines:
        draw.text((84, sy), ln, fill="#58534B", font=f_sub)
        sy += 34

    # Bottom footer strip
    draw.line([46, H - 108, W - 54, H - 108], fill=INK, width=3)
    f_foot = load_font(BOLD_FONT_PATH, 20)
    draw.text((84, H - 88), footer_tag, fill=INK, font=f_foot)

    import io, time
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    data = buf.getvalue()
    for attempt in range(4):
        try:
            Path(out_path).write_bytes(data)
            break
        except OSError:
            if attempt == 3:
                raise
            time.sleep(0.15)


def generate_icons():
    # SVG favicon
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="4" y="4" width="56" height="56" rx="14" fill="#ffda57" stroke="#25221f" stroke-width="4"/>
  <rect x="12" y="20" width="40" height="24" rx="10" fill="#fffdf6" stroke="#25221f" stroke-width="3.5"/>
  <path d="M22 27v10M17 32h10" stroke="#25221f" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="40" cy="29" r="3" fill="#ff786b" stroke="#25221f" stroke-width="1.5"/>
  <circle cx="46" cy="35" r="3" fill="#a1edcf" stroke="#25221f" stroke-width="1.5"/>
</svg>
"""
    (PUBLIC / "favicon.svg").write_text(svg, encoding="utf-8")

    for size, name in [(16, "favicon-16x16.png"), (32, "favicon-32x32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        pad = max(1, size // 16)
        draw_brand_icon(d, pad, pad, size - pad * 2)
        im.save(PUBLIC / name, format="PNG", optimize=True)

    manifest = {
        "name": "PlayFree Games",
        "short_name": "PlayFree",
        "description": "Play 27 classic & adventure browser games instantly with no downloads or login required.",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#f7f5f0",
        "theme_color": "#ffda57",
        "icons": [
            {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
        ],
    }
    (PUBLIC / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


def parse_catalog():
    src = (ROOT / "shared" / "gameCatalog.js").read_text(encoding="utf-8")
    pattern = re.compile(
        r'\{\s*id:\s*(\d+),\s*slug:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*genre:\s*(\d+),\s*playMode:\s*"([^"]+)",\s*minPlayers:\s*\d+,\s*maxPlayers:\s*\d+,\s*playerLabel:\s*"([^"]+)"'
    )
    items = []
    for m in pattern.finditer(src):
        items.append({
            "id": int(m.group(1)),
            "slug": m.group(2),
            "name": m.group(3),
            "genre": int(m.group(4)),
            "playMode": m.group(5),
            "playerLabel": m.group(6),
        })
    return items


def main():
    generate_icons()

    # Core pages
    render_og_card(OG_DIR / "home.png", "Play Free Online Games", "47 instant browser games: 3D open worlds, stunts, arcade, fighting & multiplayer.", ["47 FREE GAMES", "3D OPEN WORLDS", "ONLINE & AI"], YELLOW)
    render_og_card(OG_DIR / "games.png", "All 47 Browser Games", "Browse Desi Streets 3D, Outbreak City 3D, Stunt Arena 3D, Metro Surfer & Chess.", ["ALL GAMES", "ZERO DOWNLOADS"], MINT)
    render_og_card(OG_DIR / "single-player.png", "Single Player Games", "28 solo hits: 3D worlds, Metro Surfer, Crossy Hop, Cube Beat, Moto Stunt X & more.", ["28 SOLO GAMES", "INSTANT PLAY"], MINT)
    render_og_card(OG_DIR / "two-player.png", "2 Player Online & vs AI", "13 head-to-head duels online or vs AI Bot: Shadow Duel, Chess, Carrom & more.", ["13 DUELS", "ONLINE OR AI BOT"], YELLOW)
    render_og_card(OG_DIR / "multiplayer.png", "Online Multiplayer Rooms", "6 live party games for 2 to 12 friends with invite links & QR codes.", ["6 PARTY GAMES", "2-12 PLAYERS"], LAVENDER)
    render_og_card(OG_DIR / "new-games.png", "New Games on PlayFree", "Play Desi Streets 3D, Shadow Duel, Street Brawl, Hill Driver & Jungle Dash.", ["3D & FIGHTING", "INSTANT PLAY"], CORAL)
    render_og_card(OG_DIR / "categories.png", "Browse Game Categories", "Arcade, Action, Puzzle, Skill, Strategy, Driving & Adventure, Sports & Physics.", ["9 CATEGORIES", "47 GAMES"], SKY)
    render_og_card(OG_DIR / "guides.png", "PlayFree Gaming Guides", "High-score strategies, game rules, and browser play walkthroughs.", ["GUIDES & TIPS", "PLAYFREE"], MINT)

    # Categories
    cat_meta = [
        ("arcade", "Free Arcade Games", "Fast timing, orbital launches, neon air hockey & 3D skyhopping.", "#CFC0FF"),
        ("action", "Free Action Games", "Dino Rush, stealth heists, laser dodging & invisible tag arenas.", "#FFB8A8"),
        ("puzzle", "Free Puzzle Games", "Logic grids, memory mazes, circuit routing & word party games.", "#AFDAFA"),
        ("skill", "Free Skill Games", "Carrom, Mini Golf, Table Curling, typing races & precision timing.", "#FFE182"),
        ("strategy", "Free Strategy Games", "Chess, Checkers, bridge building, tactics & social deduction.", "#B4EBC7"),
        ("sports", "Sports & Table Games", "Carrom, Air Hockey, Table Tennis, Finger Football & Mini Golf.", "#FFD1B3"),
        ("physics", "Free Physics Games", "Truss bridges, artillery demolition, marble mazes & Carrom.", "#BDE3FF"),
        ("brain-games", "Free Brain Games", "Memory, detective logic, chess, circuits & mental math challenges.", "#D4C5FF"),
        ("drawing", "Free Drawing Games", "Draw & Guess multiplayer, 8x8 pixel art & physics sketching.", "#FFC5A8"),
    ]
    for slug, title, sub, col in cat_meta:
        render_og_card(OG_CATS / f"{slug}.png", title, sub, ["CATEGORY", "FREE BROWSER PLAY"], col)

    # Guides
    guides_meta = [
        ("best-free-browser-games-without-downloads", "Best Free Browser Games Without Downloads", "Instant HTML5 games for quick breaks, laptops & phones."),
        ("best-two-player-games-same-device-and-online", "Best 2 Player Games: Same Device & Online", "12 head-to-head games for shared screens and private 2P rooms."),
        ("how-to-improve-dino-rush-high-score", "Dino Rush High Score Strategy Guide", "Master all 10 biomes, weather physics & 15 power-ups."),
        ("how-to-play-chess-for-beginners", "How to Play Chess for Beginners", "Piece movement, castling, en passant & opening fundamentals."),
        ("carrom-rules-and-scoring-explained", "Carrom Rules & Queen Cover Explained", "Baseline aiming, Red Queen cover rules & avoiding striker fouls."),
    ]
    for slug, title, sub in guides_meta:
        render_og_card(OG_GUIDES / f"{slug}.png", title, sub, ["PLAYFREE GUIDE", "STRATEGY & RULES"], YELLOW)

    # All 58 Games
    games = parse_catalog()
    for g in games:
        cat_name = GENRE_NAMES[g["genre"]]
        accent = GAME_ACCENTS[g["id"]] if g["id"] < len(GAME_ACCENTS) else GENRE_COLORS[g["genre"]]
        mode_badge = "1 PLAYER" if g["playMode"] == "single" else "2P LOCAL & ONLINE" if g["playMode"] == "local2p" else g["playerLabel"].upper()
        render_og_card(
            OG_GAMES / f"{g['slug']}.png",
            g["name"],
            f"Play {g['name']} free online in your browser. Zero downloads or sign-up.",
            [cat_name.upper(), mode_badge, "FREE PLAY"],
            accent,
        )

    print(f"Generated icons + {8 + len(cat_meta) + len(guides_meta) + len(games)} OG PNG images (1200x630).")


if __name__ == "__main__":
    main()
