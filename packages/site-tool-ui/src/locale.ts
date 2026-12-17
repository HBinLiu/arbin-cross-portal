export type Locale = "en" | "zh";

export const LOCALE_STORAGE_KEY = "arbin_locale";

const ZH_TIMEZONES = new Set([
  "Asia/Shanghai",
  "Asia/Hong_Kong",
  "Asia/Macau",
  "Asia/Taipei",
  "Asia/Chongqing",
  "Asia/Urumqi",
  "Asia/Harbin",
  "Asia/Kashgar",
]);

/** 浏览器语言优先；中文语系或常见中文时区 → zh，否则 en。可被 localStorage 覆盖。 */
export function detectLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === "zh" || saved === "en") return saved;
  } catch {
    /* ignore */
  }

  const langs = [...(navigator.languages || []), navigator.language]
    .filter(Boolean)
    .map((l) => l.toLowerCase());
  if (langs.some((l) => l === "zh" || l.startsWith("zh-"))) return "zh";

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && ZH_TIMEZONES.has(tz)) return "zh";
  } catch {
    /* ignore */
  }

  return "en";
}

export function setStoredLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* ignore */
  }
}

export type L10n = { en: string; zh: string };

export function t(copy: L10n, locale: Locale): string {
  return copy[locale] || copy.en;
}

export const UI = {
  tool: { en: "Tool", zh: "工具" },
  home: { en: "Home", zh: "首页" },
  credits: { en: "Credits", zh: "积分" },
  signIn: { en: "Sign in", zh: "登录" },
  pricing: { en: "Pricing", zh: "定价" },
  getCredits: { en: "Get credits", zh: "获取积分" },
  orders: { en: "Orders", zh: "订单" },
  logout: { en: "Log out", zh: "退出" },
  profile: { en: "Profile", zh: "账号" },
  profileNav: { en: "Profile", zh: "资料" },
  balance: { en: "Balance", zh: "余额" },
  creditPacks: { en: "Credit packs", zh: "积分包" },
  plans: { en: "Plans", zh: "套餐" },
  buy: { en: "Buy", zh: "购买" },
  amount: { en: "Amount", zh: "金额" },
  status: { en: "Status", zh: "状态" },
  sku: { en: "Item", zh: "项目" },
  noOrders: { en: "No orders yet.", zh: "还没有订单。" },
  loading: { en: "Loading…", zh: "加载中…" },
  oneTimeBilling: {
    en: "One-time purchase. This does not renew automatically.",
    zh: "一次性购买，不会自动续费。",
  },
  tryIt: { en: "Try it", zh: "试一试" },
  account: { en: "Account", zh: "账户" },
  authTitle: { en: "Sign in to run the tool", zh: "登录后即可使用工具" },
  authHint: {
    en: "New emails register automatically and receive welcome credits.",
    zh: "新邮箱会自动注册，并赠送欢迎积分。",
  },
  email: { en: "Email", zh: "邮箱" },
  password: { en: "Password", zh: "密码" },
  continue: { en: "Continue", zh: "继续" },
  tone: { en: "Tone", zh: "语气" },
  length: { en: "Length", zh: "长度" },
  chars: { en: "chars", zh: "字符" },
  credit: { en: "credit", zh: "积分" },
  creditsUnit: { en: "credits", zh: "积分" },
  lastRun: { en: "Last run", zh: "上次消耗" },
  working: { en: "Working…", zh: "处理中…" },
  trySample: { en: "Try a sample", zh: "试试示例" },
  input: { en: "Input", zh: "输入" },
  result: { en: "Result", zh: "结果" },
  clear: { en: "Clear", zh: "清空" },
  copy: { en: "Copy", zh: "复制" },
  copied: { en: "Copied", zh: "已复制" },
  placeholder: {
    en: "Paste your text here…",
    zh: "在此粘贴文本…",
  },
  resultPlaceholder: {
    en: "Your result will appear here after you run the tool.",
    zh: "运行后，结果会显示在这里。",
  },
  launchApp: { en: "Launch app", zh: "打开工具" },
  heroSupport: {
    en: "Sign in on this site, spend credits per run, and keep your result.",
    zh: "在本站登录，按次消耗积分，结果留在这里。",
  },
  painTitle: { en: "What gets in the way", zh: "常见卡点" },
  trustTitle: { en: "Credits, account, and billing", zh: "积分、账号与计费" },
  howItWorks: { en: "See how it works", zh: "了解用法" },
  whyUse: { en: "Why teams use", zh: "为什么选择" },
  howTitle: { en: "How it works", zh: "使用方式" },
  readyTitle: { en: "Ready in one paste", zh: "粘贴即可开始" },
  readyBody: {
    en: "Open the tool console, sign in, and run your first job with welcome credits.",
    zh: "打开工具台并登录，使用欢迎积分完成第一次运行。",
  },
  footerNote: {
    en: "powered by Arbin control plane · credits billed per run",
    zh: "由 Arbin 中台驱动 · 按次消耗积分",
  },
  short: { en: "short", zh: "短" },
  medium: { en: "medium", zh: "中" },
  tones: {
    professional: { en: "professional", zh: "专业" },
    casual: { en: "casual", zh: "轻松" },
    friendly: { en: "friendly", zh: "友好" },
    confident: { en: "confident", zh: "自信" },
    concise: { en: "concise", zh: "简洁" },
    empathetic: { en: "empathetic", zh: "共情" },
  } as Record<string, L10n>,
} as const;
