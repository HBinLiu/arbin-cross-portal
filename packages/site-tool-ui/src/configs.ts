import type { ToolId } from "@arbin/commerce-sdk";
import type { L10n } from "./locale";

export type SiteTheme = {
  accent: string;
  accentSoft: string;
  ink: string;
  muted: string;
  surface: string;
  canvas: string;
  displayFont: string;
  bodyFont: string;
};

export type SiteToolConfig = {
  toolId: ToolId;
  brand: string;
  tagline: L10n;
  description: L10n;
  ctaLabel: L10n;
  webCtaLabel: L10n;
  webPort: number;
  appPort: number;
  theme: SiteTheme;
  features: Array<{ title: L10n; body: L10n }>;
  steps: Array<{ title: L10n; body: L10n }>;
  samples: Array<{ label: L10n; text: L10n }>;
  billingNote: L10n;
  disclaimer: L10n;
  tones?: string[];
  lengths?: Array<"short" | "medium">;
  relatedCta?: { label: L10n; href: string };
};

const fonts = {
  displayFont: '"Fraunces", Georgia, serif',
  bodyFont: '"IBM Plex Sans", "Segoe UI", sans-serif',
};

export const SITE_TOOL_CONFIGS: Record<string, SiteToolConfig> = {
  humanizer: {
    toolId: "humanizer",
    brand: "PlainlyWrite",
    tagline: {
      en: "Make AI drafts sound natural",
      zh: "让 AI 草稿读起来更自然",
    },
    description: {
      en: "Paste stiff or generic AI copy and get a clearer rewrite that reads like a person wrote it — without promising detector bypass.",
      zh: "粘贴生硬或套路化的 AI 文案，得到更清晰、更像真人写的改写。我们不承诺「过检测」。",
    },
    ctaLabel: { en: "Humanize text", zh: "人性化改写" },
    webCtaLabel: { en: "Open the tool", zh: "打开工具" },
    webPort: 4311,
    appPort: 3011,
    theme: {
      ...fonts,
      accent: "#1f6b45",
      accentSoft: "#d7ebda",
      ink: "#14201a",
      muted: "#4a5c52",
      surface: "#ffffff",
      canvas: "#eef3ec",
    },
    features: [
      {
        title: { en: "Keep the meaning", zh: "保留原意" },
        body: { en: "Edits for rhythm and clarity instead of spinning synonyms.", zh: "重在节奏与清晰度，而不是同义词堆砌。" },
      },
      {
        title: { en: "Credit-based runs", zh: "按积分计费" },
        body: { en: "Pay as you go with site credits — length-aware pricing.", zh: "按站积分随用随扣，费用随文本长度变化。" },
      },
      {
        title: { en: "Copy-ready output", zh: "即拷即用" },
        body: { en: "One panel in, one panel out. Copy and ship.", zh: "左进右出，复制即可发布。" },
      },
    ],
    steps: [
      { title: { en: "Paste", zh: "粘贴" }, body: { en: "Drop in the draft you want to soften.", zh: "放入需要润色的草稿。" } },
      { title: { en: "Run", zh: "运行" }, body: { en: "We rewrite with your site credits.", zh: "使用站点积分完成改写。" } },
      { title: { en: "Ship", zh: "发布" }, body: { en: "Copy the result into your doc or CMS.", zh: "复制结果到文档或 CMS。" } },
    ],
    samples: [
      {
        label: { en: "Blog intro", zh: "博客开头" },
        text: {
          en: "In today's rapidly evolving digital landscape, it is important to note that leveraging cutting-edge solutions can empower teams to unlock unprecedented value across the entire customer journey.",
          zh: "在当今快速发展的数字化浪潮中，我们需要认识到，充分利用前沿方案能够赋能团队，在整个客户旅程中释放前所未有的价值。",
        },
      },
    ],
    billingNote: {
      en: "1 credit per 500 characters (minimum 1).",
      zh: "每 500 字符 1 积分（最少 1）。",
    },
    disclaimer: {
      en: "PlainlyWrite improves readability. It does not claim to evade AI detectors or academic integrity systems.",
      zh: "PlainlyWrite 提升可读性，不宣称可规避 AI 检测或学术诚信系统。",
    },
  },
  detector: {
    toolId: "detector",
    brand: "SignalCheck",
    tagline: {
      en: "A clear signal for AI-looking prose",
      zh: "快速判断文本是否像 AI 写的",
    },
    description: {
      en: "Get a 0–100 score plus plain-language reasons. Built for quick checks — not courtroom certainty.",
      zh: "得到 0–100 分与通俗理由。适合快速筛查，不是司法鉴定。",
    },
    ctaLabel: { en: "Scan text", zh: "开始检测" },
    webCtaLabel: { en: "Open the scanner", zh: "打开检测台" },
    webPort: 4312,
    appPort: 3012,
    theme: {
      ...fonts,
      accent: "#1d4f91",
      accentSoft: "#d9e6f6",
      ink: "#121826",
      muted: "#4b5568",
      surface: "#ffffff",
      canvas: "#eef2f7",
    },
    features: [
      {
        title: { en: "Explainable cues", zh: "可解释信号" },
        body: { en: "Uniform rhythm, stock phrases, and other stylistic tells.", zh: "句长均匀、套话密度等风格线索。" },
      },
      {
        title: { en: "Fast single run", zh: "单次即出" },
        body: { en: "Flat credit cost — scan, read, decide.", zh: "固定积分，扫完就能判断。" },
      },
      {
        title: { en: "Honest framing", zh: "口径诚实" },
        body: { en: "We label this a signal, never a legal verdict.", zh: "定位为信号，而非法律结论。" },
      },
    ],
    steps: [
      { title: { en: "Paste", zh: "粘贴" }, body: { en: "Drop in the passage you want checked.", zh: "放入待检段落。" } },
      { title: { en: "Scan", zh: "扫描" }, body: { en: "Receive a score and short reasons.", zh: "获得分数与简短理由。" } },
      { title: { en: "Next step", zh: "下一步" }, body: { en: "Rewrite elsewhere if the signal looks high.", zh: "分数偏高时可去改写。" } },
    ],
    samples: [
      {
        label: { en: "AI-ish paragraph", zh: "偏 AI 段落" },
        text: {
          en: "Furthermore, it is important to note that we must delve into the robust landscape of innovation. Moreover, this seamless paradigm will empower teams to unlock value.",
          zh: "此外，需要指出的是，我们必须深入探索创新的广阔图景。而且，这一无缝范式将赋能团队释放价值。",
        },
      },
    ],
    billingNote: { en: "1 credit per scan.", zh: "每次检测 1 积分。" },
    disclaimer: {
      en: "Heuristic only. Short text and edited writing reduce reliability.",
      zh: "仅为启发式结果。短文本与人工润色会降低可靠性。",
    },
    relatedCta: {
      label: { en: "Rewrite on PlainlyWrite", zh: "去 PlainlyWrite 改写" },
      href: "http://127.0.0.1:3011",
    },
  },
  tone_shift: {
    toolId: "tone_shift",
    brand: "ToneShift",
    tagline: {
      en: "Change the tone, keep the point",
      zh: "换语气，不改要点",
    },
    description: {
      en: "Pick a voice — professional, casual, concise, and more — then rewrite in one pass.",
      zh: "选择专业、轻松、简洁等语气，一次完成改写。",
    },
    ctaLabel: { en: "Shift tone", zh: "转换语气" },
    webCtaLabel: { en: "Open ToneShift", zh: "打开 ToneShift" },
    webPort: 4313,
    appPort: 3013,
    theme: {
      ...fonts,
      accent: "#9a3412",
      accentSoft: "#f3e0d4",
      ink: "#1c1410",
      muted: "#6b5346",
      surface: "#ffffff",
      canvas: "#f6efe8",
    },
    features: [
      {
        title: { en: "Preset voices", zh: "预设语气" },
        body: { en: "Six practical tones for email, posts, and docs.", zh: "六种实用语气，覆盖邮件、帖文与文档。" },
      },
      {
        title: { en: "Meaning first", zh: "原意优先" },
        body: { en: "We rephrase delivery, not invent new claims.", zh: "改的是表达方式，不编造新信息。" },
      },
      {
        title: { en: "Same workflow", zh: "同一流程" },
        body: { en: "Familiar paste → run → copy loop.", zh: "熟悉的粘贴 → 运行 → 复制。" },
      },
    ],
    steps: [
      { title: { en: "Paste", zh: "粘贴" }, body: { en: "Add the text that needs a new voice.", zh: "放入需要换语气的文本。" } },
      { title: { en: "Choose tone", zh: "选语气" }, body: { en: "Select from the preset list.", zh: "从预设列表中选择。" } },
      { title: { en: "Rewrite", zh: "改写" }, body: { en: "Copy the shifted version.", zh: "复制转换后的版本。" } },
    ],
    samples: [
      {
        label: { en: "Support reply", zh: "客服回复" },
        text: {
          en: "We have received your request and will get back to you as soon as possible. Thank you for your patience.",
          zh: "我们已收到您的请求，会尽快回复。感谢您的耐心等待。",
        },
      },
    ],
    billingNote: {
      en: "1 credit per 500 characters (minimum 1).",
      zh: "每 500 字符 1 积分（最少 1）。",
    },
    disclaimer: {
      en: "Tone presets are guidance for the model, not a brand style guide.",
      zh: "语气预设仅供模型参考，不是品牌语料库。",
    },
    tones: ["professional", "casual", "friendly", "confident", "concise", "empathetic"],
  },
  summarizer: {
    toolId: "summarizer",
    brand: "Briefly",
    tagline: {
      en: "Long text, short takeaways",
      zh: "长文变短，抓住要点",
    },
    description: {
      en: "Turn articles and notes into a short or medium brief with optional bullets.",
      zh: "把文章与笔记收成短摘要或中等篇幅要点。",
    },
    ctaLabel: { en: "Summarize", zh: "生成摘要" },
    webCtaLabel: { en: "Open Briefly", zh: "打开 Briefly" },
    webPort: 4314,
    appPort: 3014,
    theme: {
      ...fonts,
      accent: "#0f766e",
      accentSoft: "#d5efeb",
      ink: "#10241f",
      muted: "#456059",
      surface: "#ffffff",
      canvas: "#eaf3f1",
    },
    features: [
      {
        title: { en: "Two lengths", zh: "两种长度" },
        body: { en: "Short snapshot or medium brief with bullets.", zh: "短摘要或带要点的中等篇幅。" },
      },
      {
        title: { en: "Paste only", zh: "仅粘贴" },
        body: { en: "No PDF or URL crawl in v1 — keep it fast.", zh: "首版不做 PDF/URL 抓取，保持轻快。" },
      },
      {
        title: { en: "Skim-ready", zh: "适合速览" },
        body: { en: "Designed for research and meeting notes.", zh: "适合研究材料与会议纪要。" },
      },
    ],
    steps: [
      { title: { en: "Paste", zh: "粘贴" }, body: { en: "Drop in the long-form text.", zh: "放入长文本。" } },
      { title: { en: "Pick length", zh: "选长度" }, body: { en: "Short or medium.", zh: "短或中。" } },
      { title: { en: "Brief", zh: "阅读" }, body: { en: "Read the summary and bullets.", zh: "查看摘要与要点。" } },
    ],
    samples: [
      {
        label: { en: "Meeting notes", zh: "会议纪要" },
        text: {
          en: "We discussed Q2 roadmap priorities. Growth wants onboarding improvements by May. Engineering flagged API rate limits as a blocker.",
          zh: "我们讨论了 Q2 路线图优先级。增长希望 5 月前改进引导流程。工程侧指出 API 限流是阻塞项。",
        },
      },
    ],
    billingNote: {
      en: "1 credit per 500 characters (minimum 1).",
      zh: "每 500 字符 1 积分（最少 1）。",
    },
    disclaimer: {
      en: "Summaries can miss nuance — verify critical facts in the source.",
      zh: "摘要可能遗漏细节，关键事实请回原文核对。",
    },
    lengths: ["short", "medium"],
  },
  seo_meta: {
    toolId: "seo_meta",
    brand: "MetaSpark",
    tagline: {
      en: "Titles and metas that fit the SERP",
      zh: "适配搜索结果的标题与描述",
    },
    description: {
      en: "Paste a page or product description. Get SEO title, meta description, and Open Graph copy with length awareness.",
      zh: "粘贴页面或产品说明，生成带长度意识的 SEO 标题、描述与 OG 文案。",
    },
    ctaLabel: { en: "Generate meta", zh: "生成 Meta" },
    webCtaLabel: { en: "Open MetaSpark", zh: "打开 MetaSpark" },
    webPort: 4315,
    appPort: 3015,
    theme: {
      ...fonts,
      accent: "#b45309",
      accentSoft: "#f5e6d3",
      ink: "#1c140c",
      muted: "#6b5746",
      surface: "#ffffff",
      canvas: "#f4eee6",
    },
    features: [
      {
        title: { en: "SERP-minded lengths", zh: "兼顾展示长度" },
        body: { en: "Titles and descriptions aimed at common limits.", zh: "标题与描述贴近常见展示上限。" },
      },
      {
        title: { en: "OG included", zh: "含 OG" },
        body: { en: "Social preview fields in the same run.", zh: "同一次生成社交预览字段。" },
      },
      {
        title: { en: "Paste a brief", zh: "粘贴说明即可" },
        body: { en: "No crawler required — you bring the copy.", zh: "无需爬虫，你提供文案即可。" },
      },
    ],
    steps: [
      { title: { en: "Describe", zh: "描述" }, body: { en: "Paste what the page is about.", zh: "粘贴页面在讲什么。" } },
      { title: { en: "Generate", zh: "生成" }, body: { en: "Get title, meta, and OG fields.", zh: "得到标题、描述与 OG。" } },
      { title: { en: "Publish", zh: "上线" }, body: { en: "Copy into your CMS or theme.", zh: "复制到 CMS 或主题。" } },
    ],
    samples: [
      {
        label: { en: "SaaS page", zh: "SaaS 页面" },
        text: {
          en: "InvoiceFlow helps freelancers track time, send branded invoices, and get paid faster with automatic reminders.",
          zh: "InvoiceFlow 帮助自由职业者记录工时、发送品牌发票，并通过自动提醒更快回款。",
        },
      },
    ],
    billingNote: { en: "2 credits per generation.", zh: "每次生成 2 积分。" },
    disclaimer: {
      en: "Suggestions still need human review for brand voice and keyword fit.",
      zh: "结果仍需人工审阅品牌语气与关键词匹配。",
    },
  },
};
