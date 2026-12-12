# 03 — Brand Brief & Approved Samples: VoltPulse Media (`CLIENT_01`)

> **Machine-Readable Source:** [brand_brief_voltpulse.json](file:///Users/ajitsingh/Desktop/AI%20Prompt%20/data/brand_brief_voltpulse.json)

## 1. Client Profile

| Field | Specification |
| :--- | :--- |
| **Client ID** | `CLIENT_01` |
| **Brand Name** | **VoltPulse Media** |
| **Agency Owner** | StoryStack (Bengaluru, India) |
| **Beat & Coverage** | Consumer hardware, power electronics, wireless silicon, and semiconductor engineering |
| **Target Audience** | Indian hardware engineers, embedded/semiconductor designers, and deep-tech startup founders |
| **Editorial Positioning** | Pragmatic, benchmark-literate technical reporting that connects global public hardware standards to Indian engineering and manufacturing realities |

---

## 2. Quantified Voice & Formatting Rules

| Constraint | Policy / Threshold | Enforcement Gate |
| :--- | :--- | :--- |
| **Sentence Length Average** | `10–22 words` per sentence | Stage 2 Automated Gate (`Gate 2`) |
| **Reading Level** | `Flesch-Kincaid Grade 10–12` | Stage 2 Automated Gate (`Gate 2`) |
| **Emoji Policy** | `0` emojis on LinkedIn, Newsletters, and X/Twitter | Stage 2 Automated Gate (`Gate 2`) |
| **Structural Cadence** | Strict 4-part sequence: `Hook → Core Fact → So-What → CTA` | Stage 2 Automated Gate (`Gate 2`) |
| **Banned Clichés** | Zero tolerance for generic AI hype terms (list below) | Stage 2 Automated Gate (`Gate 2`) |
| **4-Gram Originality** | `< 15%` overlap vs. approved samples and input news summaries | Stage 3 Python Deterministic Check (`Gate 3`) |

### Banned Clichés List
`game-changer`, `revolutionize`, `delve`, `unlock the power`, `cutting-edge`, `disruptive`, `paradigm shift`, `seamless`, `in today's fast-paced world`, `tapestry`, `testament`, `next-gen magic`.

---

## 3. Standardized AI Disclosure Policy

In compliance with **ASCI's September 2026 Guidelines for Responsible Labelling of Synthetically Generated Content (SGC)** in India and StoryStack's editorial governance policy, Stage 4 programmatically appends the following non-strippable disclosure line prior to **Mandatory Manager HITL Sign-Off**:

> `Disclosure: This content was drafted with AI assistance under StoryStack editorial supervision for VoltPulse Media and human-verified prior to publication (ASCI SGC 2026).`

---

## 4. Approved Sample Posts (Anchored to Public Tech Standards)

### Sample 1 — LinkedIn Hardware Breakdown (`SAMPLE_LI_01`)
- **Channel:** LinkedIn
- **Real-World Standard Anchor (Tier 1):** PCI-SIG PCIe 5.0 Base Specification (`32 GT/s` per lane)
- **Fictional Brief Entity (Tier 2):** Kaveri-AI M5 reference board (VoltPulse Media Bengaluru test bench)
- **Cadence Verification:** Hook → Core Fact → So-What → CTA

> **Hook:** Gen5 NVMe drives promise massive throughput, yet uncooled M.2 modules throttle within ninety seconds under sustained edge-AI workloads.
>
> **Core Fact:** The PCI-SIG PCIe 5.0 specification doubles per-lane signaling to 32 GT/s for high-speed storage. Four-lane M.2 drives routinely exceed 14 GB/s in sequential reads under synthetic tests. On VoltPulse Media's Bengaluru bench, the Kaveri-AI M5 reference board pushed controller temperatures past 78°C during sustained checkpoint writes.
>
> **So-What:** Indian embedded teams designing compact fanless boxes cannot rely on bare motherboard heat spreaders anymore. Selecting Gen4 drives or adding active finned heatsinks preserves predictable latency without blowing thermal budgets.
>
> **CTA:** Read our full thermal trace breakdown on VoltPulse Media and share your M.2 cooling targets below.

---

### Sample 2 — X/Twitter Wi-Fi 7 Update (`SAMPLE_X_01`)
- **Channel:** X / Twitter (Single post, `<= 280` characters)
- **Real-World Standard Anchor (Tier 1):** IEEE 802.11be / Wi-Fi 7 (`320 MHz` channels, `4096-QAM`, Multi-Link Operation)
- **Fictional Brief Entity (Tier 2):** Nakshatra-BE7 wireless lab bench
- **Cadence Verification:** Hook → Core Fact → So-What → CTA

> **Hook:** Wi-Fi 7 peak throughput drops sharply across thick concrete walls in Indian apartments. **Core Fact:** IEEE 802.11be combines 320 MHz channels, 4096-QAM, and Multi-Link Operation. **So-What:** Nakshatra-BE7 tests confirm active steering stabilizes congested links; **CTA:** inspect latency logs on VoltPulse Media.

---

### Sample 3 — Newsletter GaN USB-C PD 3.1 Blurb (`SAMPLE_NL_01`)
- **Channel:** Weekly Hardware Newsletter
- **Real-World Standard Anchor (Tier 1):** USB-IF USB Power Delivery 3.1 Extended Power Range (`240W` at `48V / 5A`)
- **Fictional Brief Entity (Tier 2):** ArcGrid Power 240W GaN prototype (Coimbatore teardown)
- **Cadence Verification:** Hook → Core Fact → So-What → CTA

> **Hook:** High-wattage mobile workstations no longer require bulky charging bricks inside your field backpack.
>
> **Core Fact:** The USB-IF USB Power Delivery 3.1 Extended Power Range spec scales Type-C output to 240W at 48V and 5A. Gallium Nitride devices switch faster than silicon MOSFETs, cutting transformer size and heat. In our Coimbatore teardown, ArcGrid Power's 240W GaN unit hit 93 percent efficiency under full load.
>
> **So-What:** Hardware startups building portable robotics controllers can adopt one certified EPR power architecture.
>
> **CTA:** Review the full schematic notes and thermal curves in Friday's VoltPulse Media hardware dispatch.
