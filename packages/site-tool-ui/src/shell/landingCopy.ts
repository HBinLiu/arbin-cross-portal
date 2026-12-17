import type { SiteToolConfig } from "../configs";
import type { L10n } from "../locale";

export type LandingBlock = {
  title: L10n;
  body: L10n;
};

const HUMANIZER_PAINS: readonly LandingBlock[] = [
  {
    title: { en: "Drafts that share one voice", zh: "草稿都是同一种腔调" },
    body: {
      en: "Stiff AI copy repeats the same rhythm and stock phrases. You need a version that still says what you meant, in sentences a person would write.",
      zh: "生硬的 AI 文案常重复同一种节奏和套话。你需要的是原意还在、句子像人写出来的版本。",
    },
  },
  {
    title: { en: "Synonym swaps that blur the point", zh: "换词却把意思说糊" },
    body: {
      en: "Replacing words one by one is not a rewrite. A useful pass keeps the claim and changes how the sentence moves.",
      zh: "逐个替换同义词不算改写。有用的一版会保住主张，只调整句子怎么往下走。",
    },
  },
  {
    title: { en: "A result you can paste, with a clear limit", zh: "能粘贴使用，也写明做不到什么" },
    body: {
      en: "You get a clearer rewrite for a doc or CMS. Readability is the job. This tool does not claim to evade AI detectors or academic integrity systems.",
      zh: "你得到的是更清晰、可放进文档或 CMS 的改写。目标是可读性。本工具不宣称可规避 AI 检测或学术诚信系统。",
    },
  },
];

const GENERIC_PAINS: readonly LandingBlock[] = [
  {
    title: { en: "The first screen should explain the job", zh: "第一屏先讲清楚这件事" },
    body: {
      en: "A visit starts with what this tool is for, what a run costs, and what it will not claim. The input form is on the tool page.",
      zh: "访问先看到工具做什么、一次运行怎么计费、以及它不承诺什么。输入表单在工具页。",
    },
  },
  {
    title: { en: "Hand work that should be one pass", zh: "本可以一次做完的手工活" },
    body: {
      en: "Checking, rewriting, shortening, or drafting fields by hand is the slow part. You bring the text; the tool does that pass.",
      zh: "手工检查、改写、缩短或起草字段很慢。你提供文本，工具完成这一遍。",
    },
  },
  {
    title: { en: "Limits stated before you spend credits", zh: "花积分之前先看到边界" },
    body: {
      en: "Every result has a limit, and it is written on this page. Run the tool only after that limit matches what you need.",
      zh: "每种结果都有边界，并写在本页。确认边界符合你的需要后再运行。",
    },
  },
];

const GENERIC_STEPS: readonly LandingBlock[] = [
  {
    title: { en: "Open the tool", zh: "打开工具" },
    body: {
      en: "Leave this page and open the tool console.",
      zh: "离开本页，进入工具台。",
    },
  },
  {
    title: { en: "Sign in to run", zh: "登录后运行" },
    body: {
      en: "You can look around first. A run spends credits on this site.",
      zh: "可以先浏览。运行会消耗本站积分。",
    },
  },
  {
    title: { en: "Copy the result", zh: "复制结果" },
    body: {
      en: "Take the output with you when the run finishes.",
      zh: "运行结束后把结果复制走。",
    },
  },
];

const CREDIT_TRUST: LandingBlock = {
  title: { en: "Credits you can see", zh: "积分看得见" },
  body: {
    en: "Each run spends credits on this site. Buying credits or a plan is a one-time payment.",
    zh: "每次运行消耗本站积分。购买积分或套餐都是一次性付款。",
  },
};

const ACCOUNT_TRUST: LandingBlock = {
  title: { en: "An account for this site", zh: "账号只属于本站" },
  body: {
    en: "You sign in with email here. The same email on another site is a separate account. There is no cross-site sign-in.",
    zh: "在本站用邮箱登录。同一邮箱在其他站是另一个账号，没有跨站登录。",
  },
};

const RENEWAL_TRUST: LandingBlock = {
  title: { en: "No automatic renewal", zh: "不会自动续费" },
  body: {
    en: "A plan is a single period: month, quarter, or year. When it ends, we do not charge you again and we do not keep a recurring payment.",
    zh: "套餐是一次性的月、季或年周期。到期后不会再次扣款，也不会保留自动扣款。",
  },
};

export function landingPains(toolId: SiteToolConfig["toolId"]): readonly LandingBlock[] {
  return toolId === "humanizer" ? HUMANIZER_PAINS : GENERIC_PAINS;
}

export function landingSteps(config: SiteToolConfig): readonly LandingBlock[] {
  if (config.steps.length >= 3) return config.steps.slice(0, 3);
  return [...config.steps, ...GENERIC_STEPS.slice(config.steps.length)].slice(0, 3);
}

export function landingTrust(config: SiteToolConfig): LandingBlock[] {
  return [
    {
      title: CREDIT_TRUST.title,
      body: {
        en: `${CREDIT_TRUST.body.en} ${config.billingNote.en}`,
        zh: `${CREDIT_TRUST.body.zh}${config.billingNote.zh}`,
      },
    },
    ACCOUNT_TRUST,
    RENEWAL_TRUST,
  ];
}
