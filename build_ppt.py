from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE
import math

BG = RGBColor(2, 2, 8)
ACCENT = RGBColor(79, 195, 247)
WHITE = RGBColor(255, 255, 255)
DIM = RGBColor(160, 160, 180)
DIMMER = RGBColor(100, 100, 130)
FAINT = RGBColor(60, 60, 90)
WARM = RGBColor(255, 210, 140)
RED = RGBColor(255, 107, 107)
GREEN = RGBColor(100, 220, 150)
DARK_CARD = RGBColor(12, 12, 24)
CARD_BORDER = RGBColor(30, 30, 55)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

def set_bg(slide):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = BG

def txt(slide, left, top, width, height, text, size=18, color=WHITE, bold=False, align=PP_ALIGN.CENTER):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(size)
    p.font.color.rgb = color
    p.font.bold = bold
    p.font.name = 'Calibri'
    p.alignment = align
    return txBox

def multi(slide, left, top, width, height, lines, align=PP_ALIGN.CENTER):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, (text, size, color, bold) in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = text
        p.font.size = Pt(size)
        p.font.color.rgb = color
        p.font.bold = bold
        p.font.name = 'Calibri'
        p.alignment = align
        p.space_after = Pt(size * 0.6)
    return txBox

def rich(slide, left, top, width, height, parts, size=18, align=PP_ALIGN.CENTER):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    for text, color, bold in parts:
        run = p.add_run()
        run.text = text
        run.font.size = Pt(size)
        run.font.color.rgb = color
        run.font.bold = bold
        run.font.name = 'Calibri'
    return txBox

def card(slide, left, top, width, height, fill=DARK_CARD):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    s.line.color.rgb = CARD_BORDER
    s.line.width = Pt(1)
    s.shadow.inherit = False
    return s

def dot(slide, x, y, size, color):
    s = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x-size/2), Inches(y-size/2), Inches(size), Inches(size))
    s.fill.solid()
    s.fill.fore_color.rgb = color
    s.line.fill.background()
    s.shadow.inherit = False

def line(slide, x1, y1, x2, y2, color, w=1.5):
    c = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = color
    c.line.width = Pt(w)

def draw_path(slide, pts, color, w=1.5):
    for i in range(len(pts)-1):
        line(slide, pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1], color, w)

def draw_energy_strings(slide, count, chaos, color, alpha_color, glow_color, loops=False):
    """Draw static energy strings across the slide"""
    import random
    random.seed(42)
    W, H = 13.333, 7.5
    for s in range(count):
        pts = []
        n = 6 + random.randint(0, 4)
        x = random.random() * W * 0.1 - 0.3
        y = H * 0.15 + random.random() * H * 0.7
        for i in range(n):
            ox = math.sin(s * 1.7 + i * 0.9) * chaos * 0.5
            oy = math.cos(s * 2.3 + i * 1.1) * chaos * 0.8
            pts.append((x + ox, max(0.3, min(H - 0.3, y + oy))))
            x += (W * 1.1) / n + (random.random() - 0.5) * 0.8
            y += (random.random() - 0.5) * H * 0.25
            y = max(H * 0.1, min(H * 0.9, y))
        w = 0.8 + random.random() * 1.2
        draw_path(slide, pts, alpha_color, w)
        # Nodes
        for i in range(1, len(pts), 2):
            dot(slide, pts[i][0], pts[i][1], 0.06 + chaos * 0.02, glow_color)
        # Loops
        if loops and len(pts) > 4:
            idx = 2 + random.randint(0, min(2, len(pts)-4))
            if idx < len(pts):
                cx, cy = pts[idx]
                r = 0.15 + chaos * 0.05
                loop_pts = [(cx + r*math.cos(a), cy + r*math.sin(a)) for a in [i*math.pi/4 for i in range(9)]]
                draw_path(slide, loop_pts, alpha_color, w * 0.5)

E_DIM = RGBColor(25, 65, 120)
E_MED = RGBColor(40, 110, 180)
E_BRT = RGBColor(70, 170, 235)
E_RED = RGBColor(180, 60, 60)
E_RED_G = RGBColor(220, 80, 80)
E_GRN = RGBColor(60, 150, 100)
E_GRN_G = RGBColor(80, 200, 130)


# ━━━ SLIDE 1: WHAT IS A THOUGHT ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 3, 0.3, ACCENT, E_DIM, E_MED)
rich(slide, 0, 2.5, 13.333, 1.5, [
    ("What is a ", WHITE, True),
    ("thought?", ACCENT, True),
], size=52, align=PP_ALIGN.CENTER)
multi(slide, 2, 4.2, 9.333, 1.5, [
    ("Before it has a name. Before it has a shape.", 20, DIM, False),
    ("Just a pulse of energy in infinite dark.", 20, DIM, False),
], align=PP_ALIGN.CENTER)


# ━━━ SLIDE 2: IT CONNECTS ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 6, 0.5, ACCENT, E_DIM, E_MED)
rich(slide, 0, 2.2, 13.333, 1.5, [
    ("It ", WHITE, True),
    ("connects.", ACCENT, True),
], size=52, align=PP_ALIGN.CENTER)
multi(slide, 2, 3.8, 9.333, 2.5, [
    ("One thought touches a memory.", 20, DIM, False),
    ("That memory touches a fear.", 20, DIM, False),
    ("That fear touches a truth you weren't ready for.", 20, DIM, False),
    ("", 10, DIM, False),
    ("And now you're not thinking one thought.", 20, WHITE, True),
    ("You're thinking all of them. At once.", 20, WARM, True),
], align=PP_ALIGN.CENTER)


# ━━━ SLIDE 3: IT LOOPS ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 10, 0.7, ACCENT, E_DIM, E_MED, loops=True)
rich(slide, 0, 2.0, 13.333, 1.5, [
    ("It ", WHITE, True),
    ("loops.", WARM, True),
], size=52, align=PP_ALIGN.CENTER)
multi(slide, 2, 3.5, 9.333, 3.5, [
    ("The same thought. Again. And again.", 20, DIM, False),
    ("Each time deeper. Each time from a different angle.", 20, DIM, False),
    ("", 10, DIM, False),
    ("You try to solve it. You can't.", 20, WARM, False),
    ("You try to forget it. You can't.", 20, WARM, False),
    ("", 10, DIM, False),
    ("You sleep. You wake up. It's still there.", 20, DIM, False),
    ("", 10, DIM, False),
    ("And slowly, you forget where the thought ends", 18, FAINT, False),
    ("and where you begin.", 18, FAINT, False),
], align=PP_ALIGN.CENTER)


# ━━━ SLIDE 4: ENTANGLED ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 25, 2.5, RED, E_RED, E_RED_G, loops=True)
rich(slide, 0, 2.0, 13.333, 1.5, [
    ("Entangled.", RED, True),
], size=56, align=PP_ALIGN.CENTER)
multi(slide, 2, 3.5, 9.333, 3.5, [
    ("The strings knot. The vibrations clash.", 18, DIM, False),
    ("You question reality. Existence. Humanity. Truth.", 18, DIM, False),
    ("You see what others look past. You feel what others numb.", 18, DIM, False),
    ("", 10, DIM, False),
    ("Your heart races. Your hands shake. Your breath disappears.", 18, WARM, False),
    ("Your body is screaming.", 22, WHITE, True),
    ("But nobody hears it.", 22, ACCENT, True),
], align=PP_ALIGN.CENTER)


# ━━━ SLIDE 5: WATCH SEES THE STORM ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 18, 2.0, RED, E_RED, E_RED_G, loops=True)
rich(slide, 0, 1.0, 13.333, 1.0, [
    ("But your ", WHITE, True),
    ("watch ", ACCENT, True),
    ("sees the storm.", WHITE, True),
], size=40, align=PP_ALIGN.CENTER)

# Vital cards
vitals = [("Heart Rate", "138", "BPM"), ("HRV", "8", "ms"), ("EDA", "18.0", "μS"),
          ("Resp Rate", "36", "/min"), ("Skin Temp", "34.8", "°C")]
for i, (name, val, unit) in enumerate(vitals):
    x = 1.5 + i * 2.2
    card(slide, x, 2.5, 1.9, 1.6)
    txt(slide, x, 2.55, 1.9, 0.3, name, 9, DIMMER, True)
    txt(slide, x, 2.9, 1.9, 0.7, val, 28, RED, True)
    txt(slide, x, 3.5, 1.9, 0.3, unit, 10, FAINT)

multi(slide, 2, 4.5, 9.333, 2.5, [
    ("Your body knows before your mind does.", 18, DIM, False),
    ("HRV drops minutes before panic peaks.", 18, DIM, False),
    ("Apple Watch matches medical ECG at 99%.", 18, DIM, False),
    ("", 10, DIM, False),
    ("The storm is visible before you feel it.", 18, WARM, True),
], align=PP_ALIGN.CENTER)


# ━━━ SLIDE 6: A FRIEND ARRIVES ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 12, 1.0, ACCENT, E_DIM, E_BRT, loops=True)
rich(slide, 0, 0.8, 13.333, 1.0, [
    ("A ", WHITE, True),
    ("friend ", ACCENT, True),
    ("arrives.", WHITE, True),
], size=44, align=PP_ALIGN.CENTER)

# Birds
birds = [("🐧","Pingu"),("🦉","Owl"),("🐦","Robin"),("🕊️","Dove"),("🦩","Flamingo"),
         ("🦅","Eagle"),("🦜","Parrot"),("🦢","Swan"),("🪶","Feather"),("🐦‍⬛","Crow")]
for i, (emoji, name) in enumerate(birds):
    col = i % 5
    row = i // 5
    x = 2.0 + col * 1.9
    y = 2.0 + row * 1.3
    card(slide, x, y, 1.6, 1.1)
    txt(slide, x, y + 0.05, 1.6, 0.6, emoji, 24)
    txt(slide, x, y + 0.7, 1.6, 0.3, name, 11, DIM, True)

# Quote
card(slide, 2.5, 4.8, 8.333, 1.4, RGBColor(8, 14, 24))
txt(slide, 2.8, 4.9, 7.733, 0.8,
    '"Hey. Your heart\'s racing but you\'re safe. I\'m here.\nLet me ask you something — if you could live inside any painting, which one?"',
    14, DIM, False, PP_ALIGN.LEFT)
txt(slide, 2.8, 5.7, 7.733, 0.3,
    "— Pingu, redirecting your thoughts to the safe zone", 10, FAINT, False, PP_ALIGN.LEFT)


# ━━━ SLIDE 7: STRINGS UNTANGLE ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 6, 0.25, GREEN, E_GRN, E_GRN_G)
rich(slide, 0, 1.5, 13.333, 1.0, [
    ("The strings ", WHITE, True),
    ("untangle.", GREEN, True),
], size=48, align=PP_ALIGN.CENTER)

# Green vitals
gvitals = [("Heart Rate", "72", "BPM"), ("HRV", "60", "ms"), ("EDA", "2.0", "μS"),
           ("Resp Rate", "14", "/min"), ("Skin Temp", "36.6", "°C")]
for i, (name, val, unit) in enumerate(gvitals):
    x = 1.5 + i * 2.2
    card(slide, x, 3.0, 1.9, 1.6)
    txt(slide, x, 3.05, 1.9, 0.3, name, 9, DIMMER, True)
    txt(slide, x, 3.4, 1.9, 0.7, val, 28, GREEN, True)
    txt(slide, x, 4.0, 1.9, 0.3, unit, 10, FAINT)

multi(slide, 2, 5.0, 9.333, 2.0, [
    ("The thought is still there.", 20, DIM, False),
    ("But it's no longer the only thing in the room.", 20, DIM, False),
    ("The mind found its way back.", 20, ACCENT, True),
], align=PP_ALIGN.CENTER)


# ━━━ SLIDE 8: WHAT WE PREVENT ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 5, 0.2, ACCENT, E_DIM, E_MED)
rich(slide, 0, 1.0, 13.333, 1.0, [
    ("What we ", WHITE, True),
    ("prevent.", ACCENT, True),
], size=44, align=PP_ALIGN.CENTER)

txt(slide, 2, 2.2, 9.333, 0.6,
    "When a mind is trapped with no voice to guide it —\nthe consequences are real.", 16, DIM, False, PP_ALIGN.CENTER)

items = [
    "Panic attacks that spiral into hours of suffering",
    "Isolation — withdrawing from a world that feels too loud",
    "Self-medication — numbing what could be redirected",
    "The darkest moments — when the thought loop has no exit",
    "Chronic anxiety becoming a way of life",
]
for i, item in enumerate(items):
    y = 3.2 + i * 0.55
    card(slide, 3, y, 7.333, 0.45)
    txt(slide, 3.3, y + 0.05, 6.733, 0.35, item, 13, DIM, False, PP_ALIGN.LEFT)

txt(slide, 0, 6.2, 13.333, 0.6,
    "One conversation at the right moment can change the direction of a life.",
    17, ACCENT, True)


# ━━━ SLIDE 9: HOW IT'S BUILT ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 3, 0.15, ACCENT, E_DIM, E_MED)
rich(slide, 0, 0.5, 13.333, 0.8, [
    ("How it's ", WHITE, True),
    ("built.", ACCENT, True),
], size=38, align=PP_ALIGN.CENTER)

# Detection column
card(slide, 1.5, 1.6, 5.0, 4.0)
txt(slide, 1.8, 1.7, 4.4, 0.3, "DETECTION", 11, ACCENT, True, PP_ALIGN.LEFT)
det_items = [
    "Apple Watch + HealthKit — real-time HR, HRV, SpO2, temperature, respiratory rate, EDA",
    "Panic score algorithm combining all 8 vitals",
    "3-5 minute early warning before conscious panic",
    "99% correlation with medical ECG",
]
for j, item in enumerate(det_items):
    txt(slide, 1.8, 2.2 + j * 0.65, 4.4, 0.55, item, 13, DIM, False, PP_ALIGN.LEFT)

# Response column
card(slide, 6.833, 1.6, 5.0, 4.0)
txt(slide, 7.133, 1.7, 4.4, 0.3, "RESPONSE", 11, ACCENT, True, PP_ALIGN.LEFT)
resp_items = [
    "Gemini AI — vitals-aware, adaptive conversation",
    "10 bird companions with unique personalities and voices",
    "Nature bird call sounds before speaking",
    "Zero cloud. All data on-device. Zero login.",
    "Your storms stay private.",
]
for j, item in enumerate(resp_items):
    c = WARM if j == 4 else DIM
    b = True if j == 4 else False
    txt(slide, 7.133, 2.2 + j * 0.6, 4.4, 0.5, item, 13, c, b, PP_ALIGN.LEFT)

txt(slide, 0, 6.5, 13.333, 0.4,
    "REACT NATIVE  ·  EXPO  ·  HEALTHKIT  ·  GEMINI AI  ·  ON-DEVICE STORAGE",
    10, FAINT, False, PP_ALIGN.CENTER)


# ━━━ SLIDE 10: CHALLENGES ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 3, 0.15, ACCENT, E_DIM, E_MED)
rich(slide, 0, 0.5, 13.333, 0.8, [
    ("What's ", WHITE, True),
    ("hard. ", WARM, True),
    ("What's ", WHITE, True),
    ("next.", ACCENT, True),
], size=38, align=PP_ALIGN.CENTER)

# Challenges
card(slide, 1.5, 1.6, 5.0, 3.5, RGBColor(18, 14, 10))
txt(slide, 1.8, 1.7, 4.4, 0.3, "CHALLENGES", 11, WARM, True, PP_ALIGN.LEFT)
chals = [
    "Every nervous system is different — model must personalize",
    "Consumer watches ≠ lab equipment",
    "Being a friend without becoming a doctor",
    "Making AI feel genuinely human",
]
for j, item in enumerate(chals):
    txt(slide, 1.8, 2.2 + j * 0.6, 4.4, 0.5, item, 13, DIM, False, PP_ALIGN.LEFT)

# What's next
card(slide, 6.833, 1.6, 5.0, 3.5)
txt(slide, 7.133, 1.7, 4.4, 0.3, "WHAT'S NEXT", 11, ACCENT, True, PP_ALIGN.LEFT)
nexts = [
    "Voice input — talk back to your bird",
    "Real-time Apple Watch HRV streaming",
    "Ocean & forest companions — whales, wolves",
    "Therapist dashboard for session review",
    "Multilingual — Nepali, Hindi, Spanish",
]
for j, item in enumerate(nexts):
    txt(slide, 7.133, 2.2 + j * 0.52, 4.4, 0.45, item, 13, DIM, False, PP_ALIGN.LEFT)


# ━━━ SLIDE 11: DEMO ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 3, 0.1, ACCENT, E_DIM, E_MED)
rich(slide, 0, 2.8, 13.333, 1.5, [
    ("Demo.", ACCENT, True),
], size=56, align=PP_ALIGN.CENTER)
txt(slide, 0, 4.3, 13.333, 0.6,
    "A storm is building. Watch what happens.", 18, DIMMER)


# ━━━ SLIDE 12: CLOSE ━━━
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide)
draw_energy_strings(slide, 4, 0.1, ACCENT, E_DIM, E_BRT)

multi(slide, 1.5, 1.5, 10.333, 2.5, [
    ("Mental health was never a disease.", 28, RGBColor(80, 80, 100), False),
    ("", 10, DIM, False),
    ("It's a mind that sees too much,", 34, WHITE, True),
    ("with no one to hold the weight.", 34, WARM, True),
], align=PP_ALIGN.CENTER)

multi(slide, 2, 4.2, 9.333, 1.5, [
    ("Every thought is a string of energy.", 22, ACCENT, True),
    ("Some just need a friend to help them find the light.", 22, ACCENT, True),
], align=PP_ALIGN.CENTER)

txt(slide, 0, 5.8, 13.333, 0.3, "Built by", 12, FAINT)
txt(slide, 0, 6.1, 13.333, 0.5, "Bishwanath Bastola", 24, RGBColor(180, 180, 200), True)
txt(slide, 0, 6.5, 13.333, 0.3, "LNP — Life Navigation through the Power of Nature", 11, FAINT)


prs.save('/Users/bishwanathbastola/CascadeProjects/LNP/LNP_Pitch.pptx')
print("Done: LNP_Pitch.pptx")
