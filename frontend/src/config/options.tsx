import { FileText, Search, Sparkles } from "lucide-react"

export const LAYOUT_DEFINITION = {
    "sidebar_min_width": 240,
    "sidebar_max_width": 640,
    "panel_min_height": 160,
}

export const SEARCH_CONFIG = {
    score_threshold: -1000,
    max_per_type: 4,
}

export const ASSET_TYPES = ["image", "video", "audio", "reference", "naration"] as const

export const LIBRARY_CONFIG = {
  page_size: 32,
}

export const NARATION_CARD_CONFIG = {
  timeline_height: 80,
  pixels_per_second: 12,
  slider_min_scale: 1,
  slider_max_scale: 10,
  slider_width: 170,
  segment_vline: true
}

export const TASK_STAGES = {
    "stages": [
        {
            "id": "script",
            "label": "Script",
            "icon": <FileText size={14} />,
        },
        {
            "id": "lib",
            "label": "Materials",
            "icon": <Search size={14} />,
        },
        {
            "id": "storyboard",
            "label": "Storyboard",
            "icon": <Sparkles size={14} />,
        },
    ]
}
