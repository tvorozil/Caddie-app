"""Bundles the real Caddie v1 design data into webapp/data/caddie_data.json (read-only on the source files)."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
def J(*p): return json.load(open(os.path.join(ROOT, *p)))
cfg = J("config", "caddie_config.json"); cal = J("config", "calendar.json"); ph = J("config", "phase_plan.json")
dr = J("drills", "drills_merged_v1.json")
from caddie import back_protocol as bp  # read-only import for the canonical Day 0-7 text
from caddie import insights  # constants + labeled EXAMPLE data for the Insights tab
from caddie import practice  # v5 practice engine constants + labeled EXAMPLE outputs (JS parity)
keep = ["id","drill_name","fault_id","fault_name","what_it_fixes","steps_summary","finish_position","lefty_notes","cue_phrase",
        "back_safety","tags","equipment","pairs_with","rank_score","micro_steps"]
drills = []
for d in dr["drills"]:
    x = {k: d.get(k) for k in keep if d.get(k) is not None}
    if "lefty_notes" in x: x["lefty_notes"] = x["lefty_notes"].replace("mirror the video", "the diagrams are already drawn lefty")
    x["mevo_rules"] = [m["rule"] for m in d.get("mevo_metrics", [])]
    drills.append(x)
courses = {}
for cid in ("beau_chene_magnolia", "beau_chene_oak"):
    c = J("courses", cid + ".json")
    courses[cid] = {"id": cid, "name": c["name"], "short": c["name"].split(" - ")[-1], "par": c["par"], "architect": c["architect"],
        "opened": c["opened"], "address": c["address"], "verified": c.get("verified", False),
        "thad_tee": c["thad_tees"]["tee"],
        "tees": [{"name": t["name"], "yards": t["length"]["value"], "rating": t["men"]["rating"], "slope": t["men"]["slope"]} for t in c["tees"]],
        "holes": [{"hole": h["hole"], "par": h["par"], "hcp": h["hcp_men"], "yards": h["yards"]} for h in c["holes"]]}
voice = open(os.path.join(ROOT, "..", "PERSONA_VOICE.md")).read()
sample = re.search(r'^> "(.+)"\s*$', voice, re.M).group(1)
out = {
  "built_from": ["config/caddie_config.json","config/phase_plan.json","config/calendar.json","config/insights_benchmarks.json","drills/drills_merged_v1.json",
                 "courses/beau_chene_magnolia.json","courses/beau_chene_oak.json","caddie/practice.py","caddie/back_protocol.py (read-only)","../PERSONA_VOICE.md"],
  "player": cfg["player"], "day_one": cfg["day_one"],
  "flags": {"live_cues_enabled": cfg["flags"]["live_cues_enabled"], "live_cues_enable_on": cfg["flags"]["live_cues_enable_on"]},
  "schedule": cfg["schedule"], "month_one_limits": cfg["month_one_limits"],
  "feels": {"match_window_seconds": cfg["feels"]["match_window_seconds"], "retire_after": cfg["feels"]["retire_after_consecutive_failures"]},
  "flow": cfg["flow"], "cues": cfg["cues"], "voice": {"rate": cfg["voice"]["speaking_rate"], "sample": sample},
  "drills": drills, "phases": ph["phases"], "safety_net": ph["safety_net"], "phase_targets": ph["phase_targets_context"],
  "calendar": cal, "courses": courses,
  "insights": insights.web_bundle(),
  "practice": practice.web_bundle(drills),
  "back_protocol": {"day_plan": {str(k): v for k, v in bp.DAY_PLAN.items()}, "red_flag_text": bp.RED_FLAG_TEXT, "disclaimer": bp.DISCLAIMER,
                    "red_flags": ["Pain traveling down a leg","Numbness, tingling or weakness in a leg or foot","Pain that wakes you at night","Pain after a fall or sharp event","Not clearly better by Day 7"]},
}
json.dump(out, open(os.path.join(HERE, "data", "caddie_data.json"), "w"), indent=1)
print("drills", len(drills), "bytes", os.path.getsize(os.path.join(HERE, "data", "caddie_data.json")))
