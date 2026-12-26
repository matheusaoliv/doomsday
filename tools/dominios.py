"""Gera data/dominios.json (Battleworld, HQ Guerras Secretas 2015).

Fonte 1 (A): tabela "Third Battleworld's locations" em https://en.wikipedia.org/wiki/Secret_Wars
Fonte 2 (B): https://en.wikipedia.org/wiki/Secret_Wars_(2015_comic_book)  (seção Battleworld e tie-ins)
Nomes da Panini: Guia dos Quadrinhos (edições brasileiras de 2016).

Regras: nada inventado. "posicao", "visual" e "cor" são escolhas ARTÍSTICAS do site (não há mapa
oficial com coordenadas nas fontes); "vizinhos" só lista o que as fontes dizem.
Rodar:  python3 tools/dominios.py
"""
import json, math, os

A = "https://en.wikipedia.org/wiki/Secret_Wars#Third_Battleworld"
B = "https://en.wikipedia.org/wiki/Secret_Wars_(2015_comic_book)"
# mencionados pelo nome na seção Battleworld/plot de B -> confirmados em duas fontes
EM_B = {"deadlands", "perfection", "new-xandar", "shield", "arcadia", "doomgard", "doomstadt", "higher-avalon",
        "bar-sinister", "utopolis", "egyptia", "isle-of-agamotto"}

# id, nome, nome_pt (P = Panini, S = tradução do site), governante (A), série (A), grupo
D = [
    ("greenland", "Greenland", ("Gamamundo", "S"), "Sem governante", "Planet Hulk", "mapa"),
    ("dystopia", "Dystopia", ("Distopia", "S"), "Sem governante", "Future Imperfect", "mapa"),
    ("domain-of-apocalypse", "Domain of Apocalypse", ("Domínio de Apocalipse", "S"), "Sem governante", "Age of Apocalypse", "mapa"),
    ("egyptia", "Egyptia", ("Egípcia", "S"), "Khonshu e Bast", "Forever Yesterday; série principal; Secret Wars Journal", "mapa"),
    ("technopolis", "Technopolis", ("Tecnópolis", "P"), "Kiri Oshiro", "Armor Wars", "mapa"),
    ("valley-of-doom", "Valley of Doom", ("Vale de Destino", "S"), "Governador Roxxon", "1872", "mapa"),
    ("spider-island", "Spider-Island", ("Ilha-Aranha", "S"), "Peter Parker", "Spider-Island", "mapa"),
    ("the-regency", "The Regency", ("A Regência", "S"), "Sem governante", "Amazing Spider-Man: Renew Your Vows", "mapa"),
    ("king-james-england", "King James' England", ("Inglaterra do Rei James", "S"), "Charles Xavier", "1602: Witch Hunter Angela", "mapa"),
    ("weirdworld", "Weirdworld", ("Mundo Estranho", "S"), "Rainha Bruxa le Fay", "Weirdworld", "mapa"),
    ("kun-lun", "K'un-L'un", ("K'un-L'un", "S"), "Imperador Shang-Chi", "Master of Kung Fu", "mapa"),
    ("utopolis", "Utopolis", ("Utopolis", "S"), "Hyperion", "Squadron Sinister", "mapa"),
    ("new-mars", "New Mars", ("Nova Marte", "S"), None, None, "mapa"),
    ("doomgard", "Doomgard", ("Doomgard", "S"), None, "Thors", "mapa"),
    ("higher-avalon", "Higher Avalon", ("Alta Avalon", "S"), "Brian Braddock", "série principal", "mapa"),
    ("arachnia", "Arachnia", ("Aracnia", "S"), "Sem governante", "Spider-Verse", "mapa"),
    ("marville", "Marville", ("Marville", "S"), None, "Giant-Size Little Marvel: AvX", "mapa"),
    ("isle-of-agamotto", "Isle of Agamotto", ("Ilha de Agamotto", "S"), "Sem governante", "série principal", "mapa"),
    ("doomstadt", "Doomstadt", ("Doomstadt", "S"), "Deus Imperador Destino", "série principal; Runaways; Ghost Racers", "mapa"),
    ("norseheim", "Norseheim", ("Norseheim", "S"), "Deus Imperador Destino", "Future Imperfect", "sub"),
    ("kingdom-of-manhattan", "Kingdom of Manhattan", ("Reino de Manhattan", "S"), None, None, "mapa"),
    ("new-attilan", "New Attilan", ("Nova Attilan", "S"), "Raio Negro (Blackagar Boltagon)", "Inhumans: Attilan Rising", "sub"),
    ("manhattan-616", "Earth-616 Manhattan", ("Manhattan da Terra-616", "S"), "Raio Negro (Blackagar Boltagon)", "Ultimate End", "sub"),
    ("manhattan-1610", "Earth-1610 Manhattan", ("Manhattan da Terra-1610", "S"), "Raio Negro (Blackagar Boltagon)", "Ultimate End", "sub"),
    ("monster-metropolis", "Manhattan: Monster Metropolis", ("Metrópole Monstro", "S"), "Sem governante", "Mrs. Deadpool and the Howling Commandos", "sub"),
    ("city", "City", ("Cidade", "S"), None, None, "mapa"),
    ("holy-wood", "Holy Wood", ("Holy Wood", "S"), "Destruído", "The Korvac Saga", "sub"),
    ("forest-hills", "Forest Hills", ("Forest Hills", "S"), "Destruído", "The Korvac Saga", "sub"),
    ("yinsen-city", "Yinsen City", ("Cidade Yinsen", "S"), "Big Boss Hill", "Captain Britain and the Mighty Defenders", "sub"),
    ("mondo-city", "Mondo City", ("Cidade Mondo", "S"), "Big Boss Hill", "Captain Britain and the Mighty Defenders", "sub"),
    ("warzone", "Warzone", ("Zona de Guerra", "S"), None, "Civil War", "mapa"),
    ("the-iron", "The Iron", ("O Ferro", "S"), "Jennifer Walters e Peter Parker", "Civil War", "sub"),
    ("the-divide", "The Divide", ("A Divisa", "S"), "Jennifer Walters e Peter Parker", "Civil War", "sub"),
    ("the-blue", "The Blue", ("O Azul", "S"), "Jennifer Walters e Peter Parker", "Civil War", "sub"),
    ("new-quack-city", "New Quack City", ("Nova Quack City", "S"), None, "Howard the Human", "mapa"),
    ("far-east", "Far East", ("Extremo Oriente", "S"), None, "Where Monsters Dwell", "mapa"),
    ("valley-of-flame", "Valley of Flame", ("Vale das Chamas", "S"), None, "Where Monsters Dwell", "mapa"),
    ("hydra-empire", "Hydra Empire", ("Império Hidra", "S"), "Confederação Unida da Hidra", "Hail Hydra", "mapa"),
    ("2099", "2099", ("2099", "S"), "Miguel Stone", "Secret Wars 2099", "mapa"),
    ("hala-field", "Hala Field", ("Campo de Hala", "S"), "Jacqueline Cochran", "Captain Marvel and the Carol Corps", "mapa"),
    ("monarchy-of-m", "Monarchy of M", ("Monarquia de M", "S"), "Rei Erik Magnus", "House of M", "mapa"),
    ("sentinel-territories", "Sentinel Territories", ("Territórios Sentinela", "S"), "Presidente Robert Kelly", "Years of Future Past", "mapa"),
    ("wastelands", "Wastelands", ("Terras Devastadas", "S"), None, "Old Man Logan", "mapa"),
    ("mutopia", "Mutopia", ("Mutopia", "S"), None, "E is For Extinction", "mapa"),
    ("westchester", "Westchester", ("Westchester", "S"), "Presidente Robert Kelly", "X-Men '92", "mapa"),
    ("killville", "Killville", ("Killville", "S"), "MODOK", "MODOK Assassin", "mapa"),
    ("arcadia", "Arcadia", ("Arcádia", "S"), "Jennifer Walters", "A-Force", "mapa"),
    ("bar-sinister", "Bar Sinister", ("Bar Sinistro", "S"), "Senhor Sinistro", "série principal; Secret Wars Journal", "mapa"),
    ("limbo", "Limbo", ("Limbo", "S"), "Madelyne Pryor", "Inferno", "mapa"),
    ("deadlands", "Deadlands", ("Terras Mortas", "S"), "Fora da jurisdição de Destino", "Marvel Zombies", "alem"),
    ("perfection", "Perfection", ("Perfeição", "S"), "Fora da jurisdição de Destino", "Age of Ultron", "alem"),
    ("new-xandar", "New Xandar", ("Nova Xandar", "S"), "Fora da jurisdição de Destino", "The Infinity Gauntlet", "alem"),
    ("shield", "Shield", ("O Escudo", "S"), "Desmoronou", "Siege", "mapa"),
    ("subterranea", "Subterranea", ("Subterrânea", "S"), "Homem-Toupeira", "Secret Wars Journal", "sub"),
    # fora do mapa da HQ (a própria fonte A separa)
    ("breakland", "Breakland", ("Breakland", "S"), "Destruído", "Siege", "fora"),
    ("x-topia", "X-Topia", ("X-Topia", "S"), "Rachel Grey", "X-Tinction Agenda", "fora"),
    ("old-town", "Old Town", ("Old Town", "S"), None, "Secret Wars Journal", "fora"),
    ("walled-city", "Walled City of New York", ("Cidade Murada de Nova York", "S"), None, "Hank Johnson, Agent of Hydra", "fora"),
    ("bug-world", "Bug World", ("Mundo Inseto", "S"), None, "Hank Johnson, Agent of Hydra", "fora"),
    ("metropolitia", "Metropolitia", ("Metropolitia", "S"), "Homem-Gorila / Barão Helmut Zemo", "Secret Wars: Agents of Atlas", "fora"),
    ("salvation", "Salvation", ("Salvação", "S"), "Sem governante", "Age of Ultron vs. Marvel Zombies", "fora"),
    ("knowhere", "Knowhere", ("Lugarnenhum", "S"), "Sem governante", "Guardians of Knowhere", "fora"),
    ("mojo-dot-mojo", "Mojo dot Mojo", ("Mojo dot Mojo", "S"), "Sem governante", "Secret Wars: Battleworld", "fora"),
    ("negative-zone", "Negative Zone", ("Zona Negativa", "S"), "Sem governante", "Civil War", "fora"),
]
# Secret Wars Too (#49-#55: paródia) e domínios sem nome (#45, #49) ficam de fora de propósito.

PAI = {"norseheim": "doomstadt", "new-attilan": "kingdom-of-manhattan", "manhattan-616": "kingdom-of-manhattan",
       "manhattan-1610": "kingdom-of-manhattan", "monster-metropolis": "kingdom-of-manhattan", "holy-wood": "city",
       "forest-hills": "city", "yinsen-city": "city", "mondo-city": "city", "the-iron": "warzone", "the-divide": "warzone",
       "the-blue": "warzone", "subterranea": "shield"}
# só relações que as fontes afirmam
VIZ = {"yinsen-city": ["warzone"], "the-iron": ["the-divide"], "the-blue": ["the-divide"], "the-divide": ["the-iron", "the-blue"],
       "subterranea": ["shield"], "deadlands": ["shield"], "perfection": ["shield"], "new-xandar": ["shield"],
       "shield": ["deadlands", "perfection", "new-xandar"], "salvation": ["deadlands", "perfection"],
       "old-town": ["domain-of-apocalypse"], "mondo-city": ["yinsen-city"]}
NOTA = {"doomstadt": "Capital do Mundo Bélico; Castelo Destino fica aqui.",
        "shield": "Muralha (antes chamada de \"Muro\") que separa Terras Mortas, Perfeição e Nova Xandar do resto. É também um Coisa gigante e consciente; cai na edição #6.",
        "deadlands": "Além do Escudo: zumbis.", "perfection": "Além do Escudo: drones de Ultron.",
        "new-xandar": "Além do Escudo: criaturas da Onda de Aniquilação.",
        "knowhere": "Orbita o Mundo Bélico como lua.", "doomgard": "Lar da Tropa Thor, a polícia do Mundo Bélico.",
        "isle-of-agamotto": "Ilha secreta do Doutor Estranho.", "negative-zone": "Fica dentro do Mundo Bélico, no núcleo.",
        "salvation": "Refúgio escondido entre Terras Mortas e Perfeição; não aparece no mapa."}
CLIMA = {"greenland": "deserto", "technopolis": "cidade de alta tecnologia", "valley-of-doom": "faroeste",
         "spider-island": "infestada de homens-aranha", "wastelands": "deserto", "limbo": "infernal",
         "valley-of-flame": "selva pré-histórica", "arcadia": "nação insular", "monster-metropolis": "subterrâneo",
         "subterranea": "subterrâneo", "king-james-england": "Inglaterra elisabetana", "2099": "cidade futurista",
         "weirdworld": "ilha flutuante, magia", "deadlands": "apocalipse zumbi", "killville": "devastada por guerra"}
# visual artístico por palavra-chave (não é dado da HQ)
VIS = [("desert|deserto|wasteland", "dunas ocre", "#c98a3c"), ("tecnolog|futur|2099|city|cidade", "torres de vidro e neon", "#4fc3ff"),
       ("faroeste|valley", "cânions vermelhos", "#b4553a"), ("selva|flame", "selva vulcânica", "#3f8f3a"),
       ("infern|limbo", "fendas de lava", "#ff4433"), ("zumbi|dead", "terra morta cinzenta", "#5b6b55"),
       ("ilha|isle|insular", "ilhas e mar", "#2f9fb0"), ("magia|weird|agamotto", "rochas flutuantes", "#9b7bff")]

def visual(d):
    k = (d[0] + " " + (CLIMA.get(d[0]) or "")).lower()
    import re
    for pat, v, c in VIS:
        if re.search(pat, k): return v, c
    return "planície de retalhos", "#2dff8a" if d[0] == "doomstadt" else "#8aa39a"


# Posição RELATIVA lida no mapa oficial (Marvel, 2014; mesma numeração da fonte A). Pixels do centro do número
# numa cópia de 1284x722 (elipse: centro 660,348, semi-eixos 555x320). Só usamos o lugar relativo: os contornos,
# cores e o desenho do site são nossos. Domínios com 2 pontos aparecem nas duas bordas do mapa (dão a volta).
MAPA = {1: [(655, 85)], 2: [(720, 120)], 3: [(140, 310), (1200, 310)], 4: [(255, 228)], 5: [(255, 348)], 6: [(280, 285)],
        7: [(343, 213)], 8: [(325, 320)], 9: [(387, 272)], 10: [(465, 395)], 11: [(380, 325)], 12: [(487, 290)], 13: [(568, 420)],
        14: [(569, 272)], 15: [(568, 340)], 16: [(512, 437)], 17: [(487, 483)], 18: [(598, 237)], 19: [(660, 302)], 20: [(617, 312)],
        21: [(624, 370)], 22: [(700, 437)], 23: [(543, 478)], 24: [(573, 500)], 25: [(655, 505)], 26: [(760, 483)], 27: [(895, 390)],
        28: [(830, 428)], 29: [(800, 280)], 30: [(930, 275)], 31: [(1040, 348)], 32: [(1045, 238)], 33: [(1105, 262)], 34: [(812, 248)],
        35: [(915, 518)], 36: [(915, 437)], 37: [(285, 568), (1040, 518)], 38: [(345, 605), (1000, 605)], 39: [(460, 605)],
        40: [(660, 590)], 41: [(500, 575), (820, 575)]}

def mapa_latlon(px, py):
    """Projeção do mapa (elipse tipo Mollweide) -> lat/lon aproximados."""
    yn = max(-.98, min(.98, (348 - py) / 320)); xn = (px - 660) / 555
    lat = math.degrees(math.asin(yn)); lon = max(-179, min(179, xn / math.sqrt(1 - yn * yn) * 180))
    return round(lat, 1), round(lon, 1)

out, mapa = [], [d for d in D if d[5] == "mapa"]
GOLD = math.pi * (3 - math.sqrt(5))
NUM = {}
k = 0
for d in D:
    if d[5] in ('mapa', 'alem'): k += 1; NUM[d[0]] = k

for i, d in enumerate(D):
    id_, nome, (pt, ptsrc), gov, serie, grupo = d
    num = NUM.get(id_)
    if id_ == "doomstadt": lat, lon = 20.0, 0.0
    elif grupo == "alem": lat, lon = -72.0, {"deadlands": -60, "perfection": 60, "new-xandar": 180}[id_]
    elif id_ == "shield": lat, lon = -55.0, 0.0
    elif grupo == "sub" or id_ == "salvation":
        p = next(o for o in out if o["id"] == (PAI.get(id_) or "deadlands")) if (PAI.get(id_) or id_ == "salvation") else None
        lat, lon = (p["posicao"]["lat"] - 4, p["posicao"]["lon"] + 6 * (1 + sum(1 for o in out if o.get("parte_de") == PAI.get(id_)))) if p else (-70, 0)
    elif grupo == "fora": lat, lon = None, None
    else:
        j = mapa.index(d); n = len(mapa)
        y = 1 - (j + .5) / n            # espiral áurea entre +80° e -45°
        lat = -45 + y * 125; lon = ((j * GOLD) * 180 / math.pi) % 360 - 180
    vis, cor = visual(d)
    conf = "alta (2 fontes)" if id_ in EM_B else ("média (1 fonte)" if grupo != "fora" else "baixa: fora do mapa da HQ")
    if gov is None: conf += "; governante não informado"
    out.append({
        "id": id_, "nome": nome, "nome_pt": pt, "nome_pt_origem": "Panini" if ptsrc == "P" else "tradução do site (não oficial)",
        "grupo": {"mapa": "domínio do mapa", "sub": "parte de outro domínio", "alem": "além do Escudo", "fora": "fora do mapa"}[grupo],
        "parte_de": PAI.get(id_), "governante": gov or "não informado", "origem_hq": serie or "não informado",
        "resumo": NOTA.get(id_, ("Domínio da série " + serie + ".") if serie else "Aparece no mapa; sem detalhes nas fontes."),
        "clima": CLIMA.get(id_) or "não informado", "vizinhos": VIZ.get(id_, []),
        "numero_no_mapa": num,
        "posicao": ({"lat": mapa_latlon(*MAPA[num][0])[0], "lon": mapa_latlon(*MAPA[num][0])[1], "extra": [list(mapa_latlon(*q)) for q in MAPA[num][1:]],
                     "tipo": "relativa ao mapa oficial (2014), aproximada; desenho do site é próprio"} if num in MAPA else
                    {"lat": round(lat, 1), "lon": round(lon, 1), "tipo": "artística (perto do domínio-pai)"} if lat is not None else None),
        "visual": vis, "cor": cor, "fonte": [A] + ([B] if id_ in EM_B else []), "confianca": conf,
    })

meta = {"titulo": "Domínios do Mundo Bélico (Battleworld) — Guerras Secretas, HQ de 2015",
        "contagem": {"total_no_arquivo": len(out), "numerados_no_mapa_da_hq": 41,
                     "nota": "A fonte A numera 41 entradas no mapa (#1 Greenland a #41 Escudo), mais sub-áreas (19A, 20A-D, 21A-D, 22A-C, 41A). '44' não foi confirmado em nenhuma fonte lida. Itens #42-#59 ficam fora do mapa; a paródia Secret Wars Too e domínios sem nome foram excluídos."},
        "muralha": "O Escudo separa 3 domínios do resto (fontes A e B). No mapa oficial de 2014 ele é uma faixa no sul, de leste a oeste, com Terras Mortas, Perfeição e Nova Xandar abaixo.",
        "mapa_oficial": "Marvel, 2014: a numeração é a mesma da fonte A. Usado só para posição relativa; não reproduzimos o desenho.",
        "origem_dos_dados": {"1984": "outro Mundo Bélico (o primeiro), não entra aqui", "2015": "todos os domínios deste arquivo", "cinema": "nada aqui; spoilers dos filmes ficam atrás de botão no site"},
        "fontes": {"A": A, "B": B}}
os.makedirs("data", exist_ok=True)
json.dump({"meta": meta, "dominios": out}, open("data/dominios.json", "w"), ensure_ascii=False, indent=1)
assert len({o["id"] for o in out}) == len(out) and sum(1 for o in out if o["grupo"] == "além do Escudo") == 3
print(len(out), "domínios;", sum(1 for o in out if o["confianca"].startswith("alta")), "com 2 fontes")
