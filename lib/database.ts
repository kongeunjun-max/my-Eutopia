import { env } from "cloudflare:workers";
import type {
  AppUser,
  ArchiveEntry,
  MediaAsset,
  PersonProfile,
  PublicEntry,
  PublicProfile,
} from "./types";
import { newId, sha256 } from "./security";

let initialization: Promise<void> | null = null;

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'USER',
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    locale TEXT NOT NULL DEFAULT 'ko',
    email_verified_at TEXT,
    deleted_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS person_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    short_introduction TEXT NOT NULL DEFAULT '',
    biography TEXT NOT NULL DEFAULT '',
    representative_image_id TEXT,
    lifecycle_status TEXT NOT NULL DEFAULT 'LIVING',
    discoverable INTEGER NOT NULL DEFAULT 0,
    public_page_enabled INTEGER NOT NULL DEFAULT 0,
    search_indexable INTEGER NOT NULL DEFAULT 0,
    theme_preference TEXT NOT NULL DEFAULT 'clay',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS archive_sections (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    visibility TEXT NOT NULL DEFAULT 'PRIVATE',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS prompt_questions (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    question TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS archive_entries (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    section_id TEXT,
    author_user_id TEXT NOT NULL,
    prompt_question_id TEXT,
    type TEXT NOT NULL DEFAULT 'STORY',
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    event_date TEXT,
    event_date_precision TEXT DEFAULT 'DAY',
    location_text TEXT,
    tags TEXT NOT NULL DEFAULT '[]',
    original_language TEXT NOT NULL DEFAULT 'ko',
    visibility TEXT NOT NULL DEFAULT 'PRIVATE',
    discoverable INTEGER NOT NULL DEFAULT 0,
    sensitive_content INTEGER NOT NULL DEFAULT 0,
    content_origin TEXT NOT NULL DEFAULT 'SELF_AUTHORED',
    status TEXT NOT NULL DEFAULT 'DRAFT',
    published_at TEXT,
    deleted_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS media_assets (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL,
    archive_entry_id TEXT NOT NULL,
    storage_key TEXT NOT NULL UNIQUE,
    original_filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    byte_size INTEGER NOT NULL,
    width INTEGER,
    height INTEGER,
    alt_text TEXT NOT NULL,
    checksum TEXT NOT NULL,
    upload_status TEXT NOT NULL DEFAULT 'READY',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS share_tokens (
    id TEXT PRIMARY KEY,
    entry_id TEXT NOT NULL,
    owner_user_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    revoked_at TEXT,
    expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS legacy_settings (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL UNIQUE,
    enabled INTEGER NOT NULL DEFAULT 0,
    inactivity_contact_enabled INTEGER NOT NULL DEFAULT 0,
    posthumous_default_visibility TEXT NOT NULL DEFAULT 'PRIVATE',
    allow_family_contributions INTEGER NOT NULL DEFAULT 0,
    allow_guardian_export INTEGER NOT NULL DEFAULT 0,
    allow_guardian_edits INTEGER NOT NULL DEFAULT 0,
    user_instructions TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS legacy_guardians (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    invited_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    accepted_at TEXT,
    relationship_description TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS quiet_reactions (
    id TEXT PRIMARY KEY,
    sender_user_id TEXT,
    profile_id TEXT NOT NULL,
    archive_entry_id TEXT,
    reaction_type TEXT NOT NULL,
    private_message TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    reporter_user_id TEXT,
    profile_id TEXT,
    archive_entry_id TEXT,
    category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'OPEN',
    reviewed_by TEXT,
    reviewed_at TEXT,
    resolution TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_user_id TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    metadata TEXT NOT NULL DEFAULT '{}',
    ip_hash TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS export_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    format_version TEXT NOT NULL DEFAULT '1.0',
    file_key TEXT,
    requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT,
    expires_at TEXT,
    error_message TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS discovery_history (
    id TEXT PRIMARY KEY,
    viewer_user_id TEXT,
    anonymous_session_hash TEXT,
    profile_id TEXT NOT NULL,
    viewed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    window_started_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS deletion_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'PENDING',
    execute_after TEXT NOT NULL,
    requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS profiles_discovery_idx ON person_profiles(discoverable, public_page_enabled, lifecycle_status)`,
  `CREATE INDEX IF NOT EXISTS entries_profile_idx ON archive_entries(profile_id, status, created_at)`,
  `CREATE INDEX IF NOT EXISTS entries_discovery_idx ON archive_entries(visibility, discoverable, status)`,
  `CREATE INDEX IF NOT EXISTS media_entry_idx ON media_assets(archive_entry_id)`,
  `CREATE INDEX IF NOT EXISTS reports_status_idx ON reports(status, created_at)`,
  `CREATE INDEX IF NOT EXISTS discovery_viewer_idx ON discovery_history(viewer_user_id, viewed_at)`,
];

const prompts = [
  ["small-joy", "작은 행복", "최근 당신을 웃게 한 사소한 일은 무엇인가요?"],
  ["childhood-smell", "어린 시절", "어린 시절 살던 곳에서 가장 먼저 떠오르는 냄새는 무엇인가요?"],
  ["most-yourself", "자신다움", "당신이 가장 당신다웠다고 느낀 순간은 언제인가요?"],
  ["misunderstood", "자신다움", "다른 사람들이 당신을 자주 오해하는 부분은 무엇인가요?"],
  ["changed-mind", "변화", "당신의 생각을 완전히 바꾼 경험이 있나요?"],
  ["ordinary-day", "평범한 하루", "평범하지만 잊고 싶지 않은 하루는 어떤 날인가요?"],
  ["younger-self", "어린 시절", "어린 시절의 당신에게 한마디를 전한다면 무엇인가요?"],
  ["life-principle", "가치관", "당신이 평생 지키려고 노력한 원칙은 무엇인가요?"],
  ["grateful-person", "감사", "누구에게 가장 감사한가요?"],
  ["tiny-delight", "작은 행복", "당신을 기쁘게 하는 아주 작은 것은 무엇인가요?"],
  ["good-choice", "변화", "인생에서 잘했다고 생각하는 선택은 무엇인가요?"],
  ["not-understood", "사회와 세상", "아직 이해하지 못한 것은 무엇인가요?"],
  ["future-family", "미래", "미래의 가족에게 어떤 이야기를 남기고 싶나요?"],
  ["world-keep", "사회와 세상", "세상이 앞으로도 잃지 않았으면 하는 것은 무엇인가요?"],
  ["remembered-as", "가치관", "완벽한 사람이 아니라 어떤 사람으로 기억되고 싶나요?"],
  ["favorite-place", "장소", "마음이 복잡할 때 떠오르는 장소가 있나요?"],
  ["comfort-food", "음식", "당신에게 위로가 되는 음식은 무엇인가요?"],
  ["song-memory", "음악", "한 시절을 통째로 떠올리게 하는 노래가 있나요?"],
  ["quiet-work", "일", "아무도 몰라도 스스로 자랑스러운 일이 있나요?"],
  ["family-saying", "가족", "가족에게서 자주 들었던 말은 무엇인가요?"],
  ["forgiven", "용서", "시간이 지나며 다르게 보이게 된 일이 있나요?"],
  ["regret-learned", "후회", "후회가 가르쳐준 것이 있다면 무엇인가요?"],
  ["failed-kindly", "실패", "실패한 자신에게 지금 어떤 말을 건네고 싶나요?"],
  ["love-action", "사랑", "당신에게 사랑은 어떤 행동으로 느껴지나요?"],
  ["daily-rhythm", "일상", "요즘 당신의 하루를 지탱하는 작은 습관은 무엇인가요?"],
  ["belonging", "관계", "어떤 사람 곁에서 편안한 자신이 되나요?"],
  ["changed-place", "장소", "오랜만에 다시 가보고 싶은 장소는 어디인가요?"],
  ["future-hope", "미래", "아직 천천히 이루고 싶은 바람이 있나요?"],
  ["thank-today", "감사", "오늘 감사한 한 가지를 꼽는다면 무엇인가요?"],
  ["plain-scene", "평범한 하루", "오늘 하루에서 사진처럼 남기고 싶은 장면은 무엇인가요?"],
] as const;

const demoProfiles = [
  {
    id: "demo-profile-harin",
    userId: "demo-user-harin",
    slug: "harin-clouds",
    displayName: "하린",
    shortIntroduction: "퇴근길 구름을 자주 올려다보는 사람",
    biography:
      "도서관 근처에서 일하며 저녁이면 천천히 집까지 걷습니다. 대단하지 않은 하루에도 오래 남는 장면이 있다고 믿습니다.",
    theme: "sunrise",
    entries: [
      ["작은 빵집의 종소리", "퇴근길 작은 빵집 문을 열면 맑은 종소리가 납니다. 빵을 사지 않는 날에도 그 소리를 들으면 하루가 잘 닫히는 기분이 듭니다.", "small-joy"],
      ["말을 다 듣고 답하기", "서둘러 조언하기보다 상대의 말이 끝날 때까지 기다리는 사람이 되고 싶습니다. 그 짧은 기다림이 존중이라고 배웠습니다.", "life-principle"],
      ["비가 그친 뒤의 버스 정류장", "비가 그친 저녁, 사람들이 하나둘 우산을 접었습니다. 젖은 의자 한쪽을 닦아 다음 사람에게 자리를 내어준 분이 있었습니다.", "ordinary-day"],
      ["이름 모를 이웃에게", "분리수거 날마다 먼저 인사해 주시는 이웃 덕분에 이 동네가 낯설지 않습니다. 성함은 모르지만 늘 감사합니다.", "grateful-person"],
    ],
  },
  {
    id: "demo-profile-doyun",
    userId: "demo-user-doyun",
    slug: "doyun-morning-tea",
    displayName: "도윤",
    shortIntroduction: "매일 아침 손으로 차를 끓입니다",
    biography:
      "오랫동안 기계를 고치는 일을 했습니다. 요즘은 고장 난 물건보다 오래 쓰고 싶은 마음을 먼저 들여다봅니다.",
    theme: "moss",
    entries: [
      ["주전자가 끓기 전", "물이 완전히 끓기 직전의 작은 소리를 좋아합니다. 하루가 시작되기 전에 잠깐 귀 기울일 수 있는 시간입니다.", "tiny-delight"],
      ["고친 흔적을 숨기지 않기", "수리한 자국은 물건이 오래 함께했다는 표식입니다. 사람도 마찬가지라 생각합니다. 흠을 감추기보다 잘 돌보는 쪽을 택합니다.", "life-principle"],
      ["화분을 옮긴 오후", "햇빛이 길게 들어오는 쪽으로 화분 세 개를 옮겼습니다. 그 일이 오늘의 가장 큰 일이었고, 충분했습니다.", "ordinary-day"],
      ["천천히 가르쳐준 선배", "처음 일을 배울 때 같은 질문을 여러 번 해도 표정 하나 바꾸지 않던 선배가 있었습니다. 저도 누군가에게 그런 사람이 되고 싶습니다.", "grateful-person"],
    ],
  },
  {
    id: "demo-profile-mina",
    userId: "demo-user-mina",
    slug: "mina-kitchen-window",
    displayName: "미나",
    shortIntroduction: "부엌 창문으로 계절을 알아차립니다",
    biography:
      "도시와 작은 마을을 오가며 번역 일을 합니다. 서로 다른 말 사이에도 비슷한 마음이 있다는 것을 자주 발견합니다.",
    theme: "clay",
    entries: [
      ["토마토가 익는 속도", "창가의 작은 토마토가 며칠에 걸쳐 붉어지는 모습을 지켜봤습니다. 매일 조금씩 달라지는 것을 알아보는 일이 기쁩니다.", "small-joy"],
      ["모르는 것은 모른다고 말하기", "정확히 모르면서 단정하지 않으려고 합니다. 모른다고 말한 뒤 함께 알아가는 대화가 더 오래갑니다.", "life-principle"],
      ["오후 네 시의 식탁", "노트북을 닫고 차가 식기 전에 한 모금 마셨습니다. 창문 밖 아이들이 집으로 돌아가는 목소리가 들렸습니다.", "ordinary-day"],
      ["문장을 기다려준 편집자", "좋은 문장을 빨리 내놓으라고 재촉하지 않고 기다려준 편집자에게 감사합니다. 그 믿음이 제 속도를 지켜주었습니다.", "grateful-person"],
    ],
  },
  {
    id: "demo-profile-sol",
    userId: "demo-user-sol",
    slug: "sol-night-bicycle",
    displayName: "솔",
    shortIntroduction: "밤의 자전거 도로에서 생각을 정리합니다",
    biography:
      "새로운 것을 배우다가 자주 길을 잃습니다. 길을 잃은 날도 기록하면 다음 선택의 지도가 된다고 생각합니다.",
    theme: "sunrise",
    entries: [
      ["초록불을 기다리는 사람들", "자전거를 세우고 신호를 기다릴 때 옆 사람의 작은 불빛이 보입니다. 각자 다른 곳으로 가지만 잠깐 같은 방향을 바라봅니다.", "small-joy"],
      ["잘못을 빨리 인정하기", "틀리지 않는 사람보다 틀렸을 때 돌아볼 줄 아는 사람이 되고 싶습니다. 변명보다 사과가 먼저라고 적어둡니다.", "life-principle"],
      ["편의점 앞의 오 분", "친구와 약속 전 편의점 앞에 앉아 아이스크림을 나눠 먹었습니다. 특별한 이야기는 없었지만 그 오 분이 선명합니다.", "ordinary-day"],
      ["길을 물어본 낯선 분", "제가 길을 잘못 알려드린 것을 알고 다시 뛰어가 바로잡았습니다. 웃으며 괜찮다고 해주신 그분의 여유를 기억합니다.", "grateful-person"],
    ],
  },
  {
    id: "demo-profile-jihu",
    userId: "demo-user-jihu",
    slug: "jihu-small-garden",
    displayName: "지후",
    shortIntroduction: "작은 텃밭에서 기다리는 법을 배웁니다",
    biography:
      "동네 사람들과 공용 텃밭을 돌봅니다. 잘 자란 것만큼 실패한 씨앗에서도 다음 계절을 배웁니다.",
    theme: "moss",
    entries: [
      ["첫 번째 완두콩", "이번 봄 첫 완두콩 세 알을 수확했습니다. 양은 적었지만 서로 한 알씩 나누어 먹는 동안 모두 웃었습니다.", "tiny-delight"],
      ["남길 몫을 생각하기", "내가 가져갈 몫만큼 다음 사람에게 남길 몫도 생각하려 합니다. 텃밭에서도, 함께 쓰는 공간에서도 그렇습니다.", "life-principle"],
      ["장갑을 말린 날", "흙 묻은 장갑을 씻어 난간에 널었습니다. 바람에 장갑 손가락이 흔들리는 모습이 누군가 인사하는 것 같았습니다.", "ordinary-day"],
      ["물을 대신 준 이웃", "여행 간 며칠 동안 모종에 물을 준 이웃 덕분에 돌아와서도 초록을 만날 수 있었습니다.", "grateful-person"],
    ],
  },
  {
    id: "demo-profile-raon",
    userId: "demo-user-raon",
    slug: "raon-radio-notes",
    displayName: "라온",
    shortIntroduction: "라디오에서 들은 낯선 노래를 적어둡니다",
    biography:
      "아침마다 종이 달력에 날씨와 들은 노래를 적습니다. 작은 메모가 지나간 계절의 문을 다시 열어줍니다.",
    theme: "clay",
    entries: [
      ["연필을 깎는 시간", "짧아진 연필을 천천히 깎고 나면 무언가 다시 시작할 수 있을 것 같습니다. 나무 향이 잠깐 방 안에 머뭅니다.", "small-joy"],
      ["먼저 안부를 묻기", "기다리기만 하면 마음이 멀어질 때가 있습니다. 생각난 사람이 있으면 짧게라도 먼저 안부를 묻습니다.", "life-principle"],
      ["창문을 닦은 오전", "오래 미뤄둔 창문 한 장을 닦았습니다. 같은 풍경인데도 조금 더 가까워 보였습니다.", "ordinary-day"],
      ["매주 같은 시간의 목소리", "오래된 친구와 매주 수요일 통화합니다. 할 말이 없는 날에도 전화를 끊지 않는 그 시간이 고맙습니다.", "grateful-person"],
    ],
  },
] as const;

function binding(): D1Database {
  const db = env.DB as D1Database | undefined;
  if (!db) {
    throw new Error(
      "D1 binding `DB`가 없습니다. .openai/hosting.json의 d1 값을 확인해주세요.",
    );
  }
  return db;
}

async function seed(db: D1Database): Promise<void> {
  const promptCount = await db
    .prepare("SELECT COUNT(*) AS count FROM prompt_questions")
    .first<{ count: number }>();
  if ((promptCount?.count ?? 0) === 0) {
    await db.batch(
      prompts.map(([id, category, question], index) =>
        db
          .prepare(
            "INSERT INTO prompt_questions (id, category, question, sort_order) VALUES (?, ?, ?, ?)",
          )
          .bind(id, category, question, index),
      ),
    );
  }

  const demoCount = await db
    .prepare(
      "SELECT COUNT(*) AS count FROM person_profiles WHERE id LIKE 'demo-profile-%'",
    )
    .first<{ count: number }>();
  if ((demoCount?.count ?? 0) > 0) return;

  const statements: D1PreparedStatement[] = [];
  for (const profile of demoProfiles) {
    statements.push(
      db
        .prepare(
          "INSERT OR IGNORE INTO users (id, email, role, status, email_verified_at) VALUES (?, ?, 'USER', 'ACTIVE', CURRENT_TIMESTAMP)",
        )
        .bind(profile.userId, `${profile.slug}@example.invalid`),
      db
        .prepare(
          `INSERT OR IGNORE INTO person_profiles
          (id, user_id, slug, display_name, short_introduction, biography, lifecycle_status, discoverable, public_page_enabled, search_indexable, theme_preference)
          VALUES (?, ?, ?, ?, ?, ?, 'LIVING', 1, 1, 0, ?)`,
        )
        .bind(
          profile.id,
          profile.userId,
          profile.slug,
          profile.displayName,
          profile.shortIntroduction,
          profile.biography,
          profile.theme,
        ),
      db
        .prepare(
          "INSERT OR IGNORE INTO archive_sections (id, profile_id, title, description, sort_order, visibility) VALUES (?, ?, ?, ?, 0, 'PUBLIC')",
        )
        .bind(
          `demo-section-${profile.slug}`,
          profile.id,
          "삶의 작은 장면들",
          "평범하지만 오래 간직하고 싶은 기억입니다.",
        ),
    );

    profile.entries.forEach(([title, body, promptId], index) => {
      const entryId = `demo-entry-${profile.slug}-${index + 1}`;
      statements.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO archive_entries
            (id, profile_id, section_id, author_user_id, prompt_question_id, type, title, body, tags, visibility, discoverable, sensitive_content, content_origin, status, published_at)
            VALUES (?, ?, ?, ?, ?, 'PROMPT', ?, ?, '[]', 'PUBLIC_DISCOVERABLE', 1, 0, 'SELF_AUTHORED', 'PUBLISHED', CURRENT_TIMESTAMP)`,
          )
          .bind(
            entryId,
            profile.id,
            `demo-section-${profile.slug}`,
            profile.userId,
            promptId,
            title,
            body,
          ),
      );
    });

    statements.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO archive_entries
          (id, profile_id, section_id, author_user_id, type, title, body, tags, visibility, discoverable, content_origin, status)
          VALUES (?, ?, ?, ?, 'SHORT', ?, ?, '[]', 'PRIVATE', 0, 'SELF_AUTHORED', 'DRAFT')`,
        )
        .bind(
          `demo-private-${profile.slug}`,
          profile.id,
          `demo-section-${profile.slug}`,
          profile.userId,
          "나만 간직하는 메모",
          "이 기록은 공개 페이지와 발견 기능에 나타나지 않는 비공개 예시입니다.",
        ),
    );
  }
  await db.batch(statements);
}

async function initialize(): Promise<void> {
  const db = binding();
  await db.batch(schemaStatements.map((statement) => db.prepare(statement)));
  await seed(db);
}

export async function getDatabase(): Promise<D1Database> {
  initialization ??= initialize();
  await initialization;
  return binding();
}

function adminEmails(): Set<string> {
  const configured = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (process.env.NODE_ENV === "development") configured.push("dev@memory.local");
  return new Set(configured);
}

export async function ensureAccount(
  email: string,
  displayName: string,
): Promise<void> {
  const db = await getDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const digest = await sha256(normalizedEmail);
  const id = `user_${digest.slice(0, 32)}`;
  const role = adminEmails().has(normalizedEmail) ? "ADMIN" : "USER";
  await db
    .prepare(
      `INSERT INTO users (id, email, role, status, email_verified_at)
       VALUES (?, ?, ?, 'ACTIVE', CURRENT_TIMESTAMP)
       ON CONFLICT(email) DO UPDATE SET
         role = excluded.role,
         updated_at = CURRENT_TIMESTAMP`,
    )
    .bind(id, normalizedEmail, role)
    .run();

  const profile = await db
    .prepare("SELECT id FROM person_profiles WHERE user_id = ?")
    .bind(id)
    .first<{ id: string }>();
  if (!profile && process.env.NODE_ENV === "development") {
    const slug = `local-${digest.slice(0, 8)}`;
    await db.batch([
      db
        .prepare(
          `INSERT INTO person_profiles
          (id, user_id, slug, display_name, short_introduction, biography, discoverable, public_page_enabled)
          VALUES (?, ?, ?, ?, '', '', 0, 0)`,
        )
        .bind(newId("profile"), id, slug, displayName),
    ]);
  }
}

export async function getUserByEmail(email: string): Promise<AppUser | null> {
  const db = await getDatabase();
  const row = await db
    .prepare(
      `SELECT id, email, role, status
       FROM users WHERE email = ? AND deleted_at IS NULL`,
    )
    .bind(email.trim().toLowerCase())
    .first<Omit<AppUser, "displayName">>();
  if (!row) return null;
  const profile = await db
    .prepare("SELECT display_name AS displayName FROM person_profiles WHERE user_id = ?")
    .bind(row.id)
    .first<{ displayName: string }>();
  return {
    ...row,
    role: row.role === "ADMIN" ? "ADMIN" : "USER",
    displayName: profile?.displayName ?? email.split("@")[0],
  };
}

export async function getProfileByUserId(
  userId: string,
): Promise<PersonProfile | null> {
  const db = await getDatabase();
  return db
    .prepare(
      `SELECT id, user_id AS userId, slug, display_name AS displayName,
       short_introduction AS shortIntroduction, biography,
       lifecycle_status AS lifecycleStatus, discoverable,
       public_page_enabled AS publicPageEnabled,
       search_indexable AS searchIndexable,
       theme_preference AS themePreference,
       created_at AS createdAt, updated_at AS updatedAt
       FROM person_profiles WHERE user_id = ?`,
    )
    .bind(userId)
    .first<PersonProfile>();
}

export async function getProfileBySlug(
  slug: string,
): Promise<PublicProfile | null> {
  const db = await getDatabase();
  return db
    .prepare(
      `SELECT id, slug, display_name AS displayName,
       short_introduction AS shortIntroduction, biography,
       lifecycle_status AS lifecycleStatus,
       theme_preference AS themePreference,
       search_indexable AS searchIndexable
       FROM person_profiles
       WHERE slug = ? AND public_page_enabled = 1
       AND lifecycle_status NOT IN ('UNDER_REVIEW', 'ARCHIVED')`,
    )
    .bind(slug)
    .first<PublicProfile>();
}

export async function getOwnerEntries(userId: string): Promise<ArchiveEntry[]> {
  const db = await getDatabase();
  const result = await db
    .prepare(
      `SELECT id, profile_id AS profileId, section_id AS sectionId,
       author_user_id AS authorUserId, prompt_question_id AS promptQuestionId,
       type, title, body, event_date AS eventDate,
       event_date_precision AS eventDatePrecision,
       location_text AS locationText, tags,
       original_language AS originalLanguage, visibility, discoverable,
       sensitive_content AS sensitiveContent, content_origin AS contentOrigin,
       status, published_at AS publishedAt, created_at AS createdAt,
       updated_at AS updatedAt
       FROM archive_entries
       WHERE author_user_id = ? AND deleted_at IS NULL
       ORDER BY updated_at DESC`,
    )
    .bind(userId)
    .all<ArchiveEntry>();
  return result.results;
}

export async function getPublicEntries(
  profileId: string,
): Promise<PublicEntry[]> {
  const db = await getDatabase();
  const result = await db
    .prepare(
      `SELECT id, profile_id AS profileId, type, title, body,
       event_date AS eventDate, event_date_precision AS eventDatePrecision,
       location_text AS locationText, tags,
       sensitive_content AS sensitiveContent, content_origin AS contentOrigin,
       published_at AS publishedAt, created_at AS createdAt
       FROM archive_entries
       WHERE profile_id = ? AND deleted_at IS NULL AND status = 'PUBLISHED'
       AND visibility IN ('PUBLIC', 'PUBLIC_DISCOVERABLE')
       ORDER BY COALESCE(published_at, created_at) DESC`,
    )
    .bind(profileId)
    .all<PublicEntry>();
  return result.results;
}

export async function getEntryById(id: string): Promise<ArchiveEntry | null> {
  const db = await getDatabase();
  return db
    .prepare(
      `SELECT id, profile_id AS profileId, section_id AS sectionId,
       author_user_id AS authorUserId, prompt_question_id AS promptQuestionId,
       type, title, body, event_date AS eventDate,
       event_date_precision AS eventDatePrecision,
       location_text AS locationText, tags,
       original_language AS originalLanguage, visibility, discoverable,
       sensitive_content AS sensitiveContent, content_origin AS contentOrigin,
       status, published_at AS publishedAt, deleted_at AS deletedAt,
       created_at AS createdAt, updated_at AS updatedAt
       FROM archive_entries WHERE id = ?`,
    )
    .bind(id)
    .first<ArchiveEntry>();
}

export async function getMediaForEntry(id: string): Promise<MediaAsset[]> {
  const db = await getDatabase();
  const result = await db
    .prepare(
      `SELECT id, archive_entry_id AS archiveEntryId,
       original_filename AS originalFilename, mime_type AS mimeType,
       byte_size AS byteSize, alt_text AS altText
       FROM media_assets
       WHERE archive_entry_id = ? AND deleted_at IS NULL AND upload_status = 'READY'
       ORDER BY created_at`,
    )
    .bind(id)
    .all<MediaAsset>();
  return result.results;
}

export async function getPromptQuestions(): Promise<
  Array<{ id: string; category: string; question: string }>
> {
  const db = await getDatabase();
  const result = await db
    .prepare(
      "SELECT id, category, question FROM prompt_questions WHERE active = 1 ORDER BY sort_order",
    )
    .all<{ id: string; category: string; question: string }>();
  return result.results;
}

export async function audit(
  actorUserId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  const db = await getDatabase();
  await db
    .prepare(
      "INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, metadata) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(
      newId("audit"),
      actorUserId,
      action,
      entityType,
      entityId,
      JSON.stringify(metadata),
    )
    .run();
}

export async function consumeRateLimit(
  key: string,
  maximum: number,
  windowMs: number,
): Promise<boolean> {
  const db = await getDatabase();
  const now = Date.now();
  const existing = await db
    .prepare("SELECT count, window_started_at AS windowStartedAt FROM rate_limits WHERE key = ?")
    .bind(key)
    .first<{ count: number; windowStartedAt: number }>();
  if (!existing || now - existing.windowStartedAt >= windowMs) {
    await db
      .prepare(
        `INSERT INTO rate_limits (key, count, window_started_at)
         VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET count = 1, window_started_at = excluded.window_started_at`,
      )
      .bind(key, now)
      .run();
    return true;
  }
  if (existing.count >= maximum) return false;
  await db
    .prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?")
    .bind(key)
    .run();
  return true;
}
