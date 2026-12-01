// B10: additive native COMBOS vocabulary; trusted source, no executable user content.
import {canonical,cleanData,sha256} from './core.mjs';
const A10=(()=>{
const RAW=[
  {
    "family": "human",
    "category": "dialogue",
    "id": "attentive_answer",
    "purpose": "Listen, acknowledge and answer calmly",
    "steps": [
      [
        "lookAt",
        {
          "x": 330,
          "y": 145
        }
      ],
      [
        "idle",
        0.8
      ],
      "nod",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      [
        "lookAt",
        null
      ]
    ],
    "text": "I understand your question."
  },
  {
    "family": "human",
    "category": "dialogue",
    "id": "clarify_uncertain",
    "purpose": "Ask for clarification after a puzzled pause",
    "steps": [
      [
        "express",
        "confused",
        1.2
      ],
      "scratchHead",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "shrug"
    ],
    "text": "Could you explain that again?"
  },
  {
    "family": "human",
    "category": "dialogue",
    "id": "polite_disagreement",
    "purpose": "Offer a respectful counterpoint",
    "steps": [
      "shake",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "present"
    ],
    "text": "I see it differently."
  },
  {
    "family": "human",
    "category": "dialogue",
    "id": "reassure_speaker",
    "purpose": "Offer reassurance after concern",
    "steps": [
      "worry",
      "relief",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "nod"
    ],
    "text": "We can work this out."
  },
  {
    "family": "human",
    "category": "dialogue",
    "id": "deliberate_reply",
    "purpose": "Think before giving a considered reply",
    "steps": [
      [
        "ponder",
        1.3
      ],
      [
        "idle",
        0.5
      ],
      [
        "explain",
        "$text",
        "$seconds"
      ],
      "nod"
    ],
    "text": "Here is what I would do."
  },
  {
    "family": "human",
    "category": "dialogue",
    "id": "quiet_confidence",
    "purpose": "Introduce an idea with restrained assurance",
    "steps": [
      "introduce",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "okSign"
    ],
    "text": "I have a proposal."
  },
  {
    "family": "human",
    "category": "dialogue",
    "id": "listen_then_decline",
    "purpose": "Listen, then decline courteously",
    "steps": [
      [
        "lookAt",
        {
          "x": 320,
          "y": 155
        }
      ],
      [
        "idle",
        1
      ],
      "shake",
      "bow",
      [
        "lookAt",
        null
      ]
    ]
  },
  {
    "family": "human",
    "category": "dialogue",
    "id": "enthusiastic_reply",
    "purpose": "Respond with an animated affirmation",
    "steps": [
      [
        "express",
        "happy",
        1.2
      ],
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "clap",
      "thumbsUp"
    ],
    "text": "That is an excellent idea!"
  },
  {
    "family": "human",
    "category": "social",
    "id": "formal_welcome",
    "purpose": "Formal greeting with self-introduction",
    "steps": [
      "salute",
      "introduce",
      "bow"
    ]
  },
  {
    "family": "human",
    "category": "social",
    "id": "friendly_arrival",
    "purpose": "Greet someone warmly without moving",
    "steps": [
      "wave",
      [
        "express",
        "happy",
        1.2
      ],
      "fingerHeart"
    ]
  },
  {
    "family": "human",
    "category": "social",
    "id": "respectful_departure",
    "purpose": "Close a meeting with respect",
    "steps": [
      "wai",
      "nod",
      "wave"
    ]
  },
  {
    "family": "human",
    "category": "social",
    "id": "quiet_request",
    "purpose": "Ask for silence and point to a relevant place",
    "steps": [
      "shush",
      [
        "point",
        {
          "x": 330,
          "y": 150
        }
      ],
      "nod"
    ]
  },
  {
    "family": "human",
    "category": "social",
    "id": "invite_closer",
    "purpose": "Invite a nearby person to approach",
    "steps": [
      "beckon",
      "present",
      "wave"
    ]
  },
  {
    "family": "human",
    "category": "social",
    "id": "celebratory_photo_pose",
    "purpose": "Pose for a celebratory photograph",
    "steps": [
      "vSign",
      "laugh",
      "fingerHeart"
    ]
  },
  {
    "family": "human",
    "category": "social",
    "id": "caution_signal",
    "purpose": "Warn others to stop and look",
    "steps": [
      "stopSign",
      "fingerWag",
      [
        "lookAt",
        {
          "x": 345,
          "y": 180
        }
      ],
      [
        "lookAt",
        null
      ]
    ]
  },
  {
    "family": "human",
    "category": "social",
    "id": "acknowledge_service",
    "purpose": "Express appreciation with thanks",
    "steps": [
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "bow",
      "thumbsUp"
    ],
    "text": "Thank you for your help."
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "shock_to_composure",
    "purpose": "Recover from an unexpected surprise",
    "steps": [
      "startle",
      [
        "express",
        "surprised",
        1.2
      ],
      "relief"
    ]
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "regret_to_repair",
    "purpose": "Express regret and regain resolve",
    "steps": [
      "facepalm",
      [
        "express",
        "sad",
        1.2
      ],
      "nod"
    ]
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "frustrated_exhale",
    "purpose": "Show frustration then a controlled pause",
    "steps": [
      [
        "express",
        "angry",
        1.2
      ],
      "crossArms",
      "relief"
    ]
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "tender_sadness",
    "purpose": "Wipe away tears and acknowledge support",
    "steps": [
      [
        "express",
        "crying",
        1.2
      ],
      "wipeTears",
      "nod"
    ]
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "embarrassed_recovery",
    "purpose": "Move from embarrassment to a tentative smile",
    "steps": [
      [
        "express",
        "embarrassed",
        1.2
      ],
      "scratchHead",
      "laugh"
    ]
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "doubt_then_accept",
    "purpose": "Consider a claim, then accept it",
    "steps": [
      "shrug",
      "ponder",
      "thumbsUp"
    ]
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "fear_to_attention",
    "purpose": "Startle and inspect the source before settling",
    "steps": [
      "startle",
      "lookAround",
      [
        "express",
        "worried",
        1.2
      ],
      [
        "idle",
        0.6
      ]
    ]
  },
  {
    "family": "human",
    "category": "emotion",
    "id": "exhaustion_to_rest",
    "purpose": "Signal fatigue and take a short seated rest",
    "steps": [
      [
        "express",
        "tired",
        1.2
      ],
      "yawnStretch",
      "sitDown",
      [
        "idle",
        1
      ],
      "standUp"
    ]
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "approach_and_greet",
    "purpose": "Walk to a nearby person and greet",
    "steps": [
      [
        "walk",
        4,
        48
      ],
      "wave",
      [
        "face",
        "front"
      ]
    ],
    "delta": 48
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "check_left_return",
    "purpose": "Investigate a position left of the mark and return",
    "steps": [
      [
        "walk",
        4,
        -50
      ],
      [
        "lookAt",
        {
          "x": 110,
          "y": 180
        }
      ],
      "lookAround",
      [
        "lookAt",
        null
      ],
      [
        "walk",
        4,
        50
      ],
      [
        "face",
        "front"
      ]
    ]
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "rightward_escort",
    "purpose": "Indicate a direction and lead the way",
    "steps": [
      [
        "face",
        "right"
      ],
      [
        "point",
        {
          "x": 360,
          "y": 190
        }
      ],
      [
        "walk",
        4,
        64
      ],
      "beckon"
    ],
    "delta": 64
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "march_then_report",
    "purpose": "March in place, salute and report",
    "steps": [
      [
        "march",
        4
      ],
      "salute",
      [
        "speak",
        "$text",
        "$seconds"
      ]
    ],
    "text": "Reporting for duty."
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "arrival_to_address",
    "purpose": "Enter and address the group",
    "steps": [
      [
        "enter",
        "left",
        160
      ],
      "present",
      [
        "explain",
        "$text",
        "$seconds"
      ]
    ],
    "text": "Welcome to our meeting."
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "exit_after_farewell",
    "purpose": "Say farewell and leave the frame",
    "steps": [
      "bow",
      "wave",
      [
        "exit",
        "right",
        180
      ]
    ],
    "post": "offstage",
    "delta": 180
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "depart_and_return",
    "purpose": "Leave, then return to the original mark",
    "steps": [
      [
        "exit",
        "left",
        180
      ],
      [
        "idle",
        0.4
      ],
      [
        "enter",
        "right",
        180
      ],
      "nod"
    ]
  },
  {
    "family": "human",
    "category": "locomotion",
    "id": "walk_pause_turn",
    "purpose": "Walk, stop to orient, then return",
    "steps": [
      [
        "walk",
        4,
        40
      ],
      "stopSign",
      [
        "face",
        "left"
      ],
      [
        "walk",
        4,
        -40
      ],
      [
        "face",
        "front"
      ]
    ]
  },
  {
    "family": "human",
    "category": "posture",
    "id": "seated_listening",
    "purpose": "Sit to listen and stand at conclusion",
    "steps": [
      "sitDown",
      [
        "lookAt",
        {
          "x": 330,
          "y": 155
        }
      ],
      [
        "idle",
        1
      ],
      "nod",
      [
        "lookAt",
        null
      ],
      "standUp"
    ]
  },
  {
    "family": "human",
    "category": "posture",
    "id": "seated_explanation",
    "purpose": "Sit to explain a subject and rise",
    "steps": [
      "sitDown",
      [
        "explain",
        "$text",
        "$seconds"
      ],
      "standUp"
    ],
    "text": "Here is the essential point."
  },
  {
    "family": "human",
    "category": "posture",
    "id": "seated_laughter",
    "purpose": "Sit, react with amusement, then stand",
    "steps": [
      "sitDown",
      "laugh",
      "clap",
      "standUp"
    ]
  },
  {
    "family": "human",
    "category": "posture",
    "id": "rest_and_stretch",
    "purpose": "Take a seated rest before stretching",
    "steps": [
      "sitDown",
      [
        "idle",
        1
      ],
      "standUp",
      "yawnStretch"
    ]
  },
  {
    "family": "human",
    "category": "posture",
    "id": "seated_concern",
    "purpose": "Show concern while seated then regain composure",
    "steps": [
      "sitDown",
      "worry",
      "headInHands",
      "standUp",
      "relief"
    ]
  },
  {
    "family": "human",
    "category": "posture",
    "id": "sit_to_inspect",
    "purpose": "Sit to examine a nearby point and rise",
    "steps": [
      "sitDown",
      [
        "lookAt",
        {
          "x": 300,
          "y": 300
        }
      ],
      [
        "idle",
        0.8
      ],
      [
        "lookAt",
        null
      ],
      "standUp"
    ]
  },
  {
    "family": "human",
    "category": "posture",
    "id": "stand_to_announce",
    "purpose": "Rise from a brief seated pause and announce",
    "steps": [
      "sitDown",
      [
        "idle",
        0.5
      ],
      "standUp",
      "callOut",
      [
        "speak",
        "$text",
        "$seconds"
      ]
    ],
    "text": "May I have your attention?"
  },
  {
    "family": "human",
    "category": "posture",
    "id": "seated_reflection",
    "purpose": "Reflect quietly and conclude",
    "steps": [
      "sitDown",
      "ponder",
      [
        "express",
        "thinking",
        1.2
      ],
      "standUp",
      "bow"
    ]
  },
  {
    "family": "human",
    "category": "education",
    "id": "introduce_topic",
    "purpose": "Introduce a topic with a key illustration",
    "steps": [
      "introduce",
      [
        "point",
        {
          "x": 340,
          "y": 140
        }
      ],
      [
        "explain",
        "$text",
        "$seconds"
      ],
      "present"
    ],
    "text": "Today we study a new idea."
  },
  {
    "family": "human",
    "category": "education",
    "id": "three_step_lesson",
    "purpose": "Explain three conceptual stages",
    "steps": [
      [
        "countFingers",
        3
      ],
      [
        "explain",
        "$text",
        "$seconds"
      ],
      "nod"
    ],
    "text": "First observe, then compare, then conclude."
  },
  {
    "family": "human",
    "category": "education",
    "id": "compare_sizes",
    "purpose": "Compare small and large examples",
    "steps": [
      [
        "showSize",
        "small"
      ],
      [
        "showSize",
        "big"
      ],
      [
        "explain",
        "$text",
        "$seconds"
      ]
    ],
    "text": "Notice how these sizes differ."
  },
  {
    "family": "human",
    "category": "education",
    "id": "question_to_class",
    "purpose": "Ask a question and wait for an answer",
    "steps": [
      "present",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      [
        "idle",
        1.3
      ],
      [
        "lookAt",
        {
          "x": 330,
          "y": 180
        }
      ],
      [
        "lookAt",
        null
      ]
    ],
    "text": "What do you think happens next?"
  },
  {
    "family": "human",
    "category": "education",
    "id": "correct_misconception",
    "purpose": "Correct an error with a visual explanation",
    "steps": [
      "shake",
      [
        "point",
        {
          "x": 320,
          "y": 170
        }
      ],
      [
        "explain",
        "$text",
        "$seconds"
      ],
      "okSign"
    ],
    "text": "The important distinction is here."
  },
  {
    "family": "human",
    "category": "education",
    "id": "summarize_lesson",
    "purpose": "Conclude a lesson with two takeaways",
    "steps": [
      [
        "countFingers",
        2
      ],
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "bow"
    ],
    "text": "Remember these two principles."
  },
  {
    "family": "human",
    "category": "education",
    "id": "demonstrate_scale",
    "purpose": "Present a medium-size example and explain its use",
    "steps": [
      [
        "showSize",
        "medium"
      ],
      [
        "point",
        {
          "x": 330,
          "y": 220
        }
      ],
      [
        "explain",
        "$text",
        "$seconds"
      ],
      "thumbsUp"
    ],
    "text": "This is our reference example."
  },
  {
    "family": "human",
    "category": "education",
    "id": "encourage_student",
    "purpose": "Encourage a hesitant student",
    "steps": [
      "beckon",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "clap"
    ],
    "text": "Try it once more. You can do it."
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "survey_horizon",
    "purpose": "Scan the horizon and identify a direction",
    "steps": [
      "lookAround",
      [
        "lookAt",
        {
          "x": 345,
          "y": 100
        }
      ],
      [
        "point",
        {
          "x": 350,
          "y": 150
        }
      ],
      [
        "lookAt",
        null
      ]
    ]
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "inspect_ground",
    "purpose": "Notice something low and investigate",
    "steps": [
      [
        "lookAt",
        {
          "x": 240,
          "y": 350
        }
      ],
      "ponder",
      [
        "point",
        {
          "x": 260,
          "y": 340
        }
      ],
      [
        "lookAt",
        null
      ]
    ]
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "search_then_signal",
    "purpose": "Search for an object and signal its location",
    "steps": [
      [
        "walk",
        4,
        40
      ],
      "lookAround",
      [
        "point",
        {
          "x": 330,
          "y": 220
        }
      ],
      "callOut",
      [
        "walk",
        4,
        -40
      ],
      [
        "face",
        "front"
      ]
    ]
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "discover_artifact",
    "purpose": "Discover an unexpected artifact",
    "steps": [
      [
        "lookAt",
        {
          "x": 300,
          "y": 260
        }
      ],
      "startle",
      [
        "express",
        "happy",
        1.2
      ],
      "present",
      [
        "lookAt",
        null
      ]
    ]
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "map_orientation",
    "purpose": "Orient using left/right landmarks",
    "steps": [
      [
        "face",
        "left"
      ],
      [
        "point",
        {
          "x": 70,
          "y": 170
        }
      ],
      [
        "face",
        "right"
      ],
      [
        "point",
        {
          "x": 330,
          "y": 170
        }
      ],
      [
        "face",
        "front"
      ]
    ]
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "inspect_distant_sound",
    "purpose": "React to a distant sound and orient",
    "steps": [
      "startle",
      [
        "lookAt",
        {
          "x": 335,
          "y": 120
        }
      ],
      "lookAround",
      [
        "lookAt",
        null
      ],
      "shush"
    ]
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "uncertain_route",
    "purpose": "Compare two paths and reconsider",
    "steps": [
      [
        "point",
        {
          "x": 80,
          "y": 190
        }
      ],
      [
        "point",
        {
          "x": 340,
          "y": 190
        }
      ],
      "ponder",
      "shrug"
    ]
  },
  {
    "family": "human",
    "category": "exploration",
    "id": "return_with_report",
    "purpose": "Investigate a short route and report back",
    "steps": [
      [
        "walk",
        4,
        -40
      ],
      "lookAround",
      [
        "walk",
        4,
        40
      ],
      [
        "face",
        "front"
      ],
      [
        "speak",
        "$text",
        "$seconds"
      ]
    ],
    "text": "The route is clear."
  },
  {
    "family": "human",
    "category": "objects",
    "id": "sip_then_converse",
    "purpose": "Take a sip from a held cup then speak",
    "steps": [
      "drink",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "nod"
    ],
    "items": {
      "R": "cup"
    },
    "text": "That is refreshing."
  },
  {
    "family": "human",
    "category": "objects",
    "id": "show_cup_then_hide",
    "purpose": "Show a carried cup and stow it",
    "steps": [
      "present",
      [
        "hideItem",
        "R"
      ],
      "wave"
    ],
    "items": {
      "R": "cup"
    },
    "postItem": "hidden"
  },
  {
    "family": "human",
    "category": "objects",
    "id": "retrieve_cup_and_sip",
    "purpose": "Retrieve a stowed cup and take a sip",
    "steps": [
      [
        "showItem",
        "R"
      ],
      "drink",
      "relief"
    ],
    "items": {
      "R": "cup"
    },
    "itemsHidden": true,
    "postItem": "shown"
  },
  {
    "family": "human",
    "category": "objects",
    "id": "write_and_report",
    "purpose": "Write notes on a clipboard then report",
    "steps": [
      [
        "write",
        1.4
      ],
      [
        "readChart",
        1.2
      ],
      [
        "speak",
        "$text",
        "$seconds"
      ]
    ],
    "items": {
      "R": "clipboard"
    },
    "text": "The observations are recorded."
  },
  {
    "family": "human",
    "category": "objects",
    "id": "phone_check_and_show",
    "purpose": "Check a phone and show the result",
    "steps": [
      [
        "tapPhone",
        1.2
      ],
      [
        "showPhone",
        1.5
      ],
      "nod"
    ],
    "items": {
      "R": "phone"
    }
  },
  {
    "family": "human",
    "category": "objects",
    "id": "phone_call_then_stow",
    "purpose": "Raise a phone for a call then put it away",
    "steps": [
      "phoneUp",
      [
        "call",
        "I will be there soon.",
        1.8
      ],
      "phoneDown",
      [
        "hideItem",
        "R"
      ]
    ],
    "items": {
      "R": "phone"
    },
    "postItem": "hidden"
  },
  {
    "family": "human",
    "category": "objects",
    "id": "display_instruction_sign",
    "purpose": "Display a short instruction and reinforce it",
    "steps": [
      [
        "holdSign",
        "WAIT HERE",
        1.6
      ],
      "stopSign",
      "nod"
    ]
  },
  {
    "family": "human",
    "category": "objects",
    "id": "clipboard_review",
    "purpose": "Read a chart, write a correction, and acknowledge",
    "steps": [
      [
        "readChart",
        1.2
      ],
      "shake",
      [
        "write",
        1.4
      ],
      "thumbsUp"
    ],
    "items": {
      "R": "clipboard"
    }
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "reciprocal_greeting",
    "purpose": "A greeting acknowledged by the partner",
    "steps": [
      {
        "step": "wave",
        "with": {
          "$partner": [
            "wave"
          ]
        }
      },
      "introduce"
    ],
    "partner": "human"
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "shared_agreement",
    "purpose": "Partners acknowledge a common decision",
    "steps": [
      {
        "step": "nod",
        "with": {
          "$partner": [
            "thumbsUp"
          ]
        }
      },
      "okSign"
    ],
    "partner": "human"
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "partner_briefing",
    "purpose": "Explain to an attentive colleague",
    "steps": [
      {
        "step": [
          "explain",
          "$text",
          "$seconds"
        ],
        "with": {
          "$partner": [
            [
              "idle",
              1
            ],
            "nod"
          ]
        }
      },
      "present"
    ],
    "partner": "human",
    "text": "Here is our plan."
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "joint_celebration",
    "purpose": "Celebrate together with a synchronized cheer",
    "steps": [
      {
        "step": "cheer",
        "with": {
          "$partner": [
            "cheer"
          ]
        }
      },
      "clap"
    ],
    "partner": "human"
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "two_way_handshake",
    "purpose": "Formal agreement with reciprocal handshake",
    "steps": [
      {
        "step": [
          "handshake",
          "$partner"
        ],
        "with": {
          "$partner": [
            [
              "handshake",
              "$self"
            ]
          ]
        }
      },
      "bow"
    ],
    "partner": "human"
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "shared_high_five",
    "purpose": "Coordinate a high five and celebrate",
    "steps": [
      {
        "step": [
          "highFive",
          "$partner"
        ],
        "with": {
          "$partner": [
            [
              "highFive",
              "$self"
            ]
          ]
        }
      },
      "vSign"
    ],
    "partner": "human"
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "cup_handoff",
    "purpose": "Pass a held cup to a waiting partner",
    "steps": [
      {
        "step": [
          "handOver",
          "$partner"
        ],
        "with": {
          "$partner": [
            [
              "take",
              "$self"
            ]
          ]
        }
      },
      "nod"
    ],
    "items": {
      "R": "cup"
    },
    "partner": "human",
    "partnerItems": {
      "R": "cup"
    },
    "partnerHidden": true,
    "postItem": "hidden"
  },
  {
    "family": "human",
    "category": "teamwork",
    "id": "pet_reassurance",
    "purpose": "Reassure an animal through synchronized gentle attention",
    "steps": [
      {
        "step": [
          "stroke",
          "$partner"
        ],
        "with": {
          "$partner": [
            [
              "express",
              "curious",
              1.2
            ]
          ]
        }
      },
      "relief"
    ],
    "partner": "dog"
  },
  {
    "family": "human",
    "category": "genre",
    "id": "historical_deference",
    "purpose": "A ceremonial bow and restrained address",
    "steps": [
      "wai",
      "bow",
      [
        "speak",
        "$text",
        "$seconds"
      ]
    ],
    "text": "I request permission to speak."
  },
  {
    "family": "human",
    "category": "genre",
    "id": "council_orator",
    "purpose": "Deliver a formal council argument",
    "steps": [
      "introduce",
      [
        "explain",
        "$text",
        "$seconds"
      ],
      [
        "point",
        {
          "x": 345,
          "y": 180
        }
      ],
      "bow"
    ],
    "text": "Let us consider the common good."
  },
  {
    "family": "human",
    "category": "genre",
    "id": "fantasy_guard",
    "purpose": "Stand alert, challenge an approach and signal",
    "steps": [
      "handsOnHips",
      "stopSign",
      "callOut",
      "salute"
    ]
  },
  {
    "family": "human",
    "category": "genre",
    "id": "quest_revelation",
    "purpose": "Reveal a discovery with wonder",
    "steps": [
      "lookAround",
      [
        "express",
        "surprised",
        1.2
      ],
      "present",
      "cheer"
    ]
  },
  {
    "family": "human",
    "category": "genre",
    "id": "science_officer",
    "purpose": "Inspect a display and report a result",
    "steps": [
      [
        "lookAt",
        {
          "x": 340,
          "y": 145
        }
      ],
      [
        "point",
        {
          "x": 340,
          "y": 145
        }
      ],
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "salute",
      [
        "lookAt",
        null
      ]
    ],
    "text": "The scan is complete."
  },
  {
    "family": "human",
    "category": "genre",
    "id": "alarm_response",
    "purpose": "Notice an alarm, issue a warning, and move",
    "steps": [
      "startle",
      "callOut",
      "stopSign",
      [
        "walk",
        4,
        45
      ]
    ],
    "delta": 45
  },
  {
    "family": "human",
    "category": "genre",
    "id": "ceremonial_procession",
    "purpose": "Move in formation and acknowledge spectators",
    "steps": [
      [
        "march",
        6
      ],
      "bow",
      "wave"
    ]
  },
  {
    "family": "human",
    "category": "genre",
    "id": "diplomatic_conclusion",
    "purpose": "Make a formal closing statement",
    "steps": [
      "crossArms",
      [
        "speak",
        "$text",
        "$seconds"
      ],
      "wai",
      "nod"
    ],
    "text": "We have reached an understanding."
  },
  {
    "family": "dog",
    "id": "scent_investigation",
    "purpose": "Investigate a scent and signal discovery",
    "steps": [
      "sniff",
      [
        "walk",
        4,
        36
      ],
      "bark",
      [
        "walk",
        4,
        -36
      ]
    ],
    "category": "pet_interaction"
  },
  {
    "family": "dog",
    "id": "trained_attention",
    "purpose": "Attend a handler and offer a paw",
    "steps": [
      "sitDown",
      "tiltHead",
      "givePaw",
      "standUp"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "dog",
    "id": "friendly_approach",
    "purpose": "Approach a friend and greet",
    "steps": [
      [
        "walk",
        4,
        35
      ],
      "wagTail",
      "greet"
    ],
    "category": "pet_interaction",
    "delta": 35
  },
  {
    "family": "dog",
    "id": "alert_to_calm",
    "purpose": "React to a noise and settle",
    "steps": [
      "bark",
      [
        "express",
        "curious",
        1.2
      ],
      "pant",
      [
        "idle",
        0.5
      ]
    ],
    "category": "pet_interaction"
  },
  {
    "family": "dog",
    "id": "play_invitation",
    "purpose": "Invite play, jump and regain attention",
    "steps": [
      "playBow",
      "jump",
      "tiltHead"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "dog",
    "id": "tired_traveler",
    "purpose": "Rest after a short walk",
    "steps": [
      [
        "walk",
        4,
        35
      ],
      "pant",
      "lieDown",
      [
        "idle",
        0.6
      ],
      "standUp",
      [
        "walk",
        4,
        -35
      ]
    ],
    "category": "pet_interaction"
  },
  {
    "family": "dog",
    "id": "meal_then_attention",
    "purpose": "Finish a meal and respond to attention",
    "steps": [
      [
        "eat",
        1.4
      ],
      "tiltHead",
      "wagTail"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "cat",
    "id": "cautious_inspection",
    "purpose": "Inspect an unfamiliar object and settle",
    "steps": [
      "tiltHead",
      "tailSwish",
      "slowBlink"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "cat",
    "id": "curious_approach",
    "purpose": "Approach an object and bat at it",
    "steps": [
      [
        "walk",
        4,
        30
      ],
      "batToy",
      "tailSwish"
    ],
    "category": "pet_interaction",
    "delta": 30
  },
  {
    "family": "cat",
    "id": "groom_then_greet",
    "purpose": "Groom a paw then greet with a meow",
    "steps": [
      "lickPaw",
      "groomFace",
      "meow"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "cat",
    "id": "defensive_to_relaxed",
    "purpose": "React defensively then settle",
    "steps": [
      "archBack",
      "hiss",
      "slowBlink"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "cat",
    "id": "nap_then_stretch",
    "purpose": "Rest, rise and stretch",
    "steps": [
      "lieDown",
      [
        "idle",
        0.7
      ],
      "standUp",
      "stretch"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "cat",
    "id": "play_then_rest",
    "purpose": "Pounce, play and settle on the floor",
    "steps": [
      "pounce",
      "batToy",
      "lieDown",
      [
        "idle",
        0.6
      ],
      "standUp"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "cat",
    "id": "attention_to_friend",
    "purpose": "Turn toward a friend and respond",
    "steps": [
      [
        "face",
        "left"
      ],
      "meow",
      "purr",
      [
        "face",
        "right"
      ]
    ],
    "category": "pet_interaction"
  },
  {
    "family": "rabbit",
    "id": "forage_and_alert",
    "purpose": "Forage and react to a sound",
    "steps": [
      "eatCarrot",
      "periscope",
      "noseTwitch"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "rabbit",
    "id": "cautious_hops",
    "purpose": "Investigate with short hops and an alert stance",
    "steps": [
      [
        "hop",
        2
      ],
      "tiltHead",
      "periscope"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "rabbit",
    "id": "warning_then_calm",
    "purpose": "Signal a warning then relax",
    "steps": [
      "thump",
      [
        "express",
        "scared",
        1.2
      ],
      "noseTwitch",
      [
        "idle",
        0.6
      ]
    ],
    "category": "pet_interaction"
  },
  {
    "family": "rabbit",
    "id": "happy_arrival",
    "purpose": "Arrive with a joyful leap and settle",
    "steps": [
      [
        "walk",
        4,
        32
      ],
      "binky",
      "sitDown",
      "standUp"
    ],
    "category": "pet_interaction",
    "delta": 32
  },
  {
    "family": "rabbit",
    "id": "quiet_rest",
    "purpose": "Settle and return to alert attention",
    "steps": [
      "lieDown",
      [
        "idle",
        0.8
      ],
      "standUp",
      "periscope"
    ],
    "category": "pet_interaction"
  },
  {
    "family": "rabbit",
    "id": "explore_return",
    "purpose": "Explore a short path and return",
    "steps": [
      [
        "walk",
        4,
        32
      ],
      "noseTwitch",
      [
        "walk",
        4,
        -32
      ],
      "tiltHead"
    ],
    "category": "pet_interaction"
  }
];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),finite=x=>typeof x==='number'&&Number.isFinite(x);
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===k.slice().sort().join(',');
const clone=cleanData;
const freeze=o=>{if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
const textOk=x=>typeof x==='string'&&x.trim().length>0&&x.length<=200&&!/[<>{}\u0000-\u001f]/u.test(x);
function make(r){
 const speech=!!r.text,params=speech?[{name:'text',type:'text',maxLength:200,default:r.text},{name:'seconds',type:'seconds',min:1,max:6,default:2}]:[];
 const nativeParams=[...params.map(p=>p.name),...(r.partner?['partner']:[])];
 const id='ace_b10_'+r.id;
 return {id,label:r.id.replaceAll('_',' '),family:r.family,category:r.category,purpose:r.purpose,parameters:params,nativeParams,steps:r.steps,requirements:{items:r.items||{},itemsHidden:!!r.itemsHidden,partner:r.partner||null,partnerItems:r.partnerItems||{},partnerHidden:!!r.partnerHidden,stageProps:r.id==='pet_reassurance'?['raised_pet_platform']:[],marks:['safe_standing_mark'],minimumClearance: r.category==='locomotion'||r.category==='exploration'?220:90},pre:{posture:'standing',visible:true,localX:0},post:{posture:'standing',visible:r.post!=='offstage',localX:r.delta||0,itemR:r.postItem||null,mouth:'rest_aperture'},duration:{kind:'measured_native',maxSeconds:40,interrupt:'pause_resume_or_explicit_seek; replacement at boundary only'},channels:r.partner?['body','face','hands','partner']:['body','face','hands'],conflictPolicy:'exclusive rig ownership; sequential native actions; coordinated partner steps only',failure:'reject unknown IDs, incompatible families, missing dependencies, invalid bounds or active ownership before action construction',determinism:'native sampled timeline; fixed seed; explicit seek',sampleScene:r.category==='education'?'classroom':r.category==='exploration'?'park':r.category==='objects'?'cafe':r.category==='genre'?'ancient_plaza':'home',license:'MIT',provenance:'Original semantic choreography on existing tested native primitives',status:'candidate'};
}
const entries=RAW.map(make),by=new Map(entries.map(e=>[e.id,e]));
const get=id=>{if(typeof id!=='string'||!by.has(id))throw Error('unknown B10 composite');return clone(by.get(id));};
const catalog=()=>entries.map(e=>({...clone(e),digest:sha256(canonical(e))}));
const nameOf=s=>Array.isArray(s)?s[0]:s;
function names(e){return e.steps.flatMap(r=>r&&typeof r==='object'&&!Array.isArray(r)?[nameOf(r.step),...Object.values(r.with||{}).flat().map(nameOf)]:[nameOf(r)]);}
function shape(e){return canonical(e.steps.map(r=>r&&typeof r==='object'&&!Array.isArray(r)?{step:nameOf(r.step),with:Object.values(r.with||{}).map(v=>v.map(nameOf))}:nameOf(r)));}
function validateCatalog(runtime){
 if(entries.length!==100||by.size!==100||new Set(entries.map(e=>e.family+':'+shape(e))).size!==100)throw Error('duplicate or incomplete B10 choreography');
 if(!runtime||runtime.VERSION!=='0.87.0'||!runtime.COMBOS||typeof runtime.sequence!=='function'||typeof runtime.combo!=='function'||typeof runtime.conversation!=='function')throw Error('pinned native runtime required');
 const list=runtime.list();
 for(const e of entries){
   if(!e.purpose||!e.steps.length||e.steps.length<2||!e.sampleScene||e.parameters.some(p=>p.type==='text'&&!textOk(p.default)))throw Error('incomplete composite '+e.id);
   const actions=e.family==='human'?list.personActions:list.petActions[e.family];
   for(const step of e.steps){
     const n=nameOf(step&&typeof step==='object'&&!Array.isArray(step)?step.step:step);
     if(!actions.includes(n))throw Error(e.id+' unsupported action '+n);
     if(step&&typeof step==='object'&&!Array.isArray(step)){
       if(!e.requirements.partner||!exact(step,['step','with'])||!exact(step.with,['$partner']))throw Error('invalid partner action');
       const other=e.requirements.partner==='human'?list.personActions:list.petActions[e.requirements.partner];
       for(const t of step.with.$partner)if(!other.includes(nameOf(t)))throw Error('unsupported partner action '+e.id);
     }
   }
 }
 return true;
}
function native(e){return {params:e.nativeParams,about:e.purpose,steps:e.steps,vi:[]};}
function install(runtime){
 validateCatalog(runtime);
 const planned=entries.map(e=>[e.id,native(e)]);
 // Preflight every collision before changing any registry entry.
 for(const [id,v] of planned)if(own(runtime.COMBOS,id)&&canonical(runtime.COMBOS[id])!==canonical(v))throw Error('native combo collision '+id);
 if(planned.some(([id])=>!own(runtime.COMBOS,id))&&!Object.isExtensible(runtime.COMBOS))throw Error('native combo registry not extensible');
 const added=[];
 try{for(const [id,v] of planned)if(!own(runtime.COMBOS,id)){Object.defineProperty(runtime.COMBOS,id,{value:freeze(clone(v)),enumerable:true,writable:false,configurable:true});added.push(id);}}
 catch(e){for(const id of added)delete runtime.COMBOS[id];throw e;}
 return {installed:planned.length,added:added.length};
}
function bind(id,input={}){
 const e=get(id),p=clone(input);
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!e.parameters.some(x=>x.name===k)))throw Error('unknown composite parameter');
 return e.parameters.map(x=>{const v=own(p,x.name)?p[x.name]:x.default;if(x.type==='text'?!textOk(v):(!finite(v)||v<x.min||v>x.max))throw Error('invalid parameter '+x.name);return v;});
}
function expandSample(id){
 const e=get(id),values=Object.fromEntries(e.parameters.map(p=>[p.name,p.default]));
 const fill=s=>Array.isArray(s)?s.map(x=>typeof x==='string'&&x.startsWith('$')&&own(values,x.slice(1))?values[x.slice(1)]:x):s;
 return e.steps.map(r=>r&&typeof r==='object'&&!Array.isArray(r)?{step:fill(r.step),with:Object.fromEntries(Object.entries(r.with).map(([k,v])=>[k,v.map(fill)]))}:fill(r));
}
function demoRows(){
 const people=[],pets=[];
 for(const e of entries){
   // Paired recipes remain in the full B10 catalog/preview because the
   // upstream static demo format cannot faithfully encode multi-phase with.
   if(e.requirements.partner)continue;
   const row={label:'B10 '+e.id.slice(8).replaceAll('_',' '),steps:expandSample(e.id)};
   if(Object.keys(e.requirements.items).length)row.items=e.requirements.items;
   if(e.requirements.itemsHidden)row.itemsHidden=true;
   if(e.family!=='human'){row.species=e.family;pets.push(row);}else people.push(row);
 }
 return clone({people,pets});
}
const familyOf=(runtime,rig)=>rig instanceof runtime.RigSVG?'human':rig instanceof runtime.RigThu?rig.nv.loai:null;
const busy=new WeakMap(),itemBindings=new WeakMap();
function assertRig(runtime,rig,family,items,hidden=false){
 if(!rig||familyOf(runtime,rig)!==family||!rig.s||!rig.NGHI||typeof rig.render!=='function'||typeof rig.reset!=='function')throw Error('incompatible actor family');
 if(busy.has(rig))throw Error('actor channel ownership conflict');
 if(Math.abs(rig.s.x||0)>.05||rig.s.mo<.95||(rig.s.seat||rig.s.ngoi||rig.s.nam||rig.s.lie42e||rig.s.kneel||0)>.05)throw Error('actor must begin at visible standing mark');
 if(Object.keys(items).length&&canonical(itemBindings.get(rig)||{})!==canonical(items))throw Error('required held item must use trusted acting actor factory');
 for(const side of Object.keys(items))if(!rig.holds?.[side]||Math.abs(rig.s['item'+side]-(hidden?0:1))>.05)throw Error('required held item or visibility missing: '+side);
}
function actor(runtime,host,id,role='main',{personId='default',species=null}={}){
 const e=get(id),r=e.requirements;if(!['main','partner'].includes(role)||role==='partner'&&!r.partner)throw Error('unsupported cast role');
 validateCatalog(runtime);
 const family=role==='main'?e.family:r.partner,items=role==='main'?r.items:r.partnerItems,hidden=role==='main'?r.itemsHidden:r.partnerHidden;
 let created;
 if(family==='human'){if(typeof personId!=='string'||!own(runtime.list().people,personId))throw Error('unknown person identity');created=runtime.createCharacter(host,{id:personId,config:null,items:clone(items),itemsHidden:hidden});}
 else{const name=species||family;if(typeof name!=='string'||!own(runtime.list().pets,name)||runtime.RigThu.LOAI[name].loai!==family)throw Error('incompatible pet species');const base=runtime.RigThu.LOAI[name];const rig=new runtime.RigThu(host,{...base,nghi:{...base.nghi,ngoi:0,nam:0,flop:0}});rig.publicId=name;host.style.aspectRatio='400/330';created={rig,id:name};}
 itemBindings.set(created.rig,clone(items));
 return created;
}
function controller(runtime,id,rig,input={},context={}){
 const e=get(id),args=bind(id,input);
 if(!context||typeof context!=='object'||Object.keys(context).some(k=>!['partner','seed','clearance','items','partnerItems','stageProps'].includes(k)))throw Error('invalid acting context');
 const seed=context.seed??10010,clearance=context.clearance??0;
 if(!Number.isInteger(seed)||seed<0||seed>4294967295||!finite(clearance)||clearance<e.requirements.minimumClearance||clearance>4000)throw Error('invalid seed or insufficient mark clearance');
 if(canonical(context.items||{})!==canonical(e.requirements.items)||canonical(context.partnerItems||{})!==canonical(e.requirements.partnerItems))throw Error('held item identity declaration mismatch');
 if(canonical(context.stageProps||[])!==canonical(e.requirements.stageProps))throw Error('stage prop declaration mismatch');
 assertRig(runtime,rig,e.family,e.requirements.items,e.requirements.itemsHidden);
 const partner=context.partner;
 if(e.requirements.partner){if(!partner||partner===rig)throw Error('distinct required partner');assertRig(runtime,partner,e.requirements.partner,e.requirements.partnerItems,e.requirements.partnerHidden);args.push(partner);}
 else if(partner)throw Error('unexpected partner');
 install(runtime);
 const rigs=partner?[rig,partner]:[rig],token={};
 for(const r of rigs)busy.set(r,token);
 const snapshots=rigs.map(r=>Object.fromEntries(Object.keys(r.NGHI).map(k=>[k,r.s[k]])));
 let timelines=[],duration=0,conversation=null,closed=false,pos=0;
 const rollback=()=>{for(const tl of timelines)tl.kill();for(let i=0;i<rigs.length;i++){Object.assign(rigs[i].s,snapshots[i]);rigs[i].render();busy.delete(rigs[i]);}};
 try{
   runtime.seed(seed);
   if(partner){conversation=runtime.conversation(runtime.combo(rig,id,...args),{overlap:false,waiting:false});timelines=conversation.sequences;duration=conversation.duration;}
   else{const tl=runtime.sequence(rig,[[id,...args]],{breathe:false});timelines=[tl];duration=tl.duration();}
   if(!finite(duration)||duration<=0||duration>e.duration.maxSeconds)throw Error('measured duration outside composite contract');
   for(const tl of timelines)tl.pause(0);
 }catch(err){rollback();throw err;}
 function seek(f){if(closed||!finite(f)||f<0||f>1)throw Error('invalid or released composite seek');for(const tl of timelines){tl.pause();tl.time(Math.min(duration*f,tl.duration()));}for(const r of rigs)r.render();pos=f;return f;}
 function release(){if(closed)return;if(pos!==0&&pos!==1)throw Error('release only at explicit start/end boundary');for(const tl of timelines)tl.kill();if(pos===0)for(let i=0;i<rigs.length;i++){Object.assign(rigs[i].s,snapshots[i]);rigs[i].render();}for(const r of rigs)if(busy.get(r)===token)busy.delete(r);closed=true;}
 return Object.freeze({id,definition:e,duration,timelines,conversation,rigs,seek,pause(){if(closed)throw Error('released');for(const tl of timelines)tl.pause();return pos;},position:()=>pos,release});
}
return Object.freeze({catalog,get,validateCatalog,install,bind,expandSample,demoRows,actor,controller,names,shape});
})();
export const actingCatalog=A10.catalog;
export const getActingComposite=A10.get;
export const validateActingCatalog=A10.validateCatalog;
export const installActingCombos=A10.install;
export const bindActingParameters=A10.bind;
export const expandActingSample=A10.expandSample;
export const actingDemoRows=A10.demoRows;
export const createActingActor=A10.actor;
export const createActingController=A10.controller;
