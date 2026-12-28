// ══════════════════════════════════════════════════════════════
// §CONSTANTS
// Pack Checker Worker — EcomModa  v2.13.0
// Tool: pack_checker | Endpoints: get_order, complete_pack, get_ready_orders,
//                                 get_pick_manifest, diag, get_config
// skills: worker-builder v4.6.1 · html-builder v6.3.0 · constants v6.5.0 · order-lifecycle v1.8.0 · shopify-graphql-helper v3.4.0 · bosta-api-helper — 28-12-2026
//
// CHANGELOG v2.13.0 (28-12-2026) — ecommoda-worker-builder v3.7.1 → v4.6.1:
//   - 🔴 get_logs: `limit`/`offset` بحراسة Number.isFinite + clamp (نفس الافتراضي 100 والحد 100).
//   - 🔴 getLogs: `orderByClause(sortBy, sortDir)` بقايمة بيضاء + كاسر تعادل `id`.
//     من غير باراميترات = `timestamp DESC, id DESC` (نفس ترتيب النهارده + كاسر تعادل).
//     get_logs_count/get_logs_export ما اتغيّروش (بيتجاهلوا الترتيب عن قصد).
//   - 🔴 check-log-values.mjs → v3.2 (CHECK_VERSION).
//   - 🟡 حارس WORKER_SECRET بقى `typeof … !== 'string' || !trim()` (كان `!env.WORKER_SECRET`
//     فقيمة مسافات بس كانت بتعدّي) — نفس رسالة 500 ونفس `step: 'env'`.
//   - 🟡 getAccessToken: الثابت بقى `OAUTH_MAX_ATTEMPTS = 3` (الـ retry/backoff كان موجود من v2.7.1).
//   - 🟡 shopifyGQL: ثابت واحد `SHOPIFY_API_VERSION` + التقاط `extensions.cost`
//     (`_lastThrottle` · `_lastQueryCost` · `costLog` اختياري سادس — صفر تغيير على النداءات الحالية).
//   - 🟡 diag: سطرين `تطبيق شوبيفاي (Custom App)` + `شوبيفاي API version` (diagShopifyApp)،
//     وسطرين معلومة ℹ️ `throttleStatus` و`actualQueryCost`. `ok` الإجمالية بقت
//     `every(c => c.ok !== false)` عشان سطور المعلومة (من غير ok) ماتقلبهاش false.
//
// CHANGELOG v2.12.0 (27-12-2026):
//   - Shopify Admin API 2026-01 → 2026-10 — رقم الإصدار في URL الـ shopifyGQL بس
//     (`ecommoda-constants` §1 · `shopify-graphql-helper` v3.4.0 §1B). 13 مستند GraphQL
//     اتفحصوا على سكيما 2026-10 — كلهم سليمين، وفلتري الطابور
//     (`manual_status:Ready` · `status_2_r_e:Ready`) اتجرّبوا قراءة حية على 2026-10.
//   - مفيش gate على UNFULFILLED (الموجود `=== 'FULFILLED'` لـ isRepeatAttempt بس) —
//     FULFILLMENT_NOT_REQUIRED مايغيّرش سلوك. صفر تغيير منطق.
//   - 🟡 `ProductVariant.barcode` · `LineItem.fulfillableQuantity` · `ProductVariant.image` ·
//     `Product.featuredImage` deprecated بس شغّالين على 2026-10 — متسابين عن قصد.
//
// CHANGELOG v2.11.0:
//   - 🆕 `POST ?action=get_pick_manifest` — بنود مجموعة أوردرات من الطابور
//     (لمانفست التجهيز اللي الموظف بيطبعها ويلمّ بيها القطع من الرفوف مرة
//     واحدة). قراءة بحتة: صفر ميوتيشن وصفر كتابة D1 وصفر `type` جديد.
//     · الجسم `{ orders: [{ id, type: 'S1'|'S2' }] }` — حد أقصى
//       `PICK_MAX_ORDERS` (40) للنداء؛ الواجهة بتقسّم على دفعات.
//     · البنود من `classifyOrderItems` بالحرف (S1 ← activeItems · S2 ←
//       exchangeItems) — نفس اللي شاشة التغليف هتطلبه (درس R1).
//     · قراءة **حيّة** بتعيد فحص كل أوردر (`isPrintedNotPacked` + الإلغاء +
//       الحالة) — جدول الطابور لقطة عمرها لحد ١٠ دقايق. اللي مبقاش جاهز
//       بيرجع في `skipped` بسببه، واللي فشل جلبه في `failed`، واللي بنوده
//       مقصوصة في `truncated`. الفشل بيترجع مايتبلعش.
//     · التجميع بالـ SKU في الواجهة مش هنا (الدفعات بتتدمج).
//
// CHANGELOG v2.10.0:
//   - `profile.whereaboutsS1/S2` — قراءة `custom.package_whereabouts_s1/_s2`
//     (إضافة بحتة، صفر كتابة) عشان نافذة «اتغلّف قبل كده» تعرض مكان الطرد.
//
// CHANGELOG v2.8.0:
//   - 🔴 §S2-CYCLE — حارس «اتغلّف قبل كده» بقى بيعرف دورات الاستبدال.
//     `s2_packed_by` على مستوى الأوردر ومابيتفضّاش مع دورة جديدة، والبصمة
//     `SKU:الكمية` بس — فدورة استبدال تانية بنفس الصنف كانت **بتتحجب**
//     («لم يتم اكتشاف أي تعديل») في `get_order` و`complete_pack`، والطابور
//     بيعرضها «جاهز للتغليف» في نفس الوقت (`#55426` · 28-09-2026).
//     الحكم بقى: `extra.returnId` المسجّل ≠ أحدث دورة، أو (للصفوف القديمة)
//     أحدث دورة اتعملت **بعد** آخر تغليف S2 → دورة جديدة = مش متغلّفة.
//   - 🟡 صف `packed` بتاع S2 بقى بيسجّل `extra.returnId` و`extra.newCycle`
//     (+ `previousCyclePackedBy` لو دورة جديدة). صفر قيمة `type` جديدة.
//   - 🟡 `get_order` بيرجّع `newS2Cycle` (بيانات التغليف السابق) — الواجهة
//     بتقول «دورة استبدال جديدة». حقل إضافة بس.
//   - 🟡 آخر صف `packed` في الحارس بقى **لنفس المرحلة** — تغليف S1 مابقاش
//     بيتقارن بتغليف S2.
//   - ⚪ `createdAt` اتضاف لـ`RETURN_FIELDS` (نفس تعريف الدورة في
//     `classifyS2Subtype`).
//
// CHANGELOG v2.7.3:
//   - 🔴 `AUTH_APPS` رجعت لاسم واحد (`TOOL_NAME`) — `'warehouse_ops_center'`
//     اتشالت. `Warehouse-Operations-Center` بقى ليه Worker دخول مستقل بتاعه
//     (نفس شكل `Delivery-COD-Operations-Center`) وما بيبعتش `appId` أصلاً
//     من دلوقتي. `LOG_REGISTRY` رجعت لصف واحد (`pack_checker`) لنفس السبب.
//   - ✅ صفر أثر على الأفعال التشغيلية (`packed`) ولا على دخول الأداة
//     المستقلة — التغيير في نطاق appId/الدخول العابر للأدوات بس.
//
// CHANGELOG v2.7.2:
//   - 🟡 §LOG-REG — الحارس الديناميكي لقيم اللوج (الطبقة ٥، worker-builder
//     Step 7-ج). `writeLog` بقى بيتحقق من `LOG_REGISTRY[tool].has(type)`
//     قبل الكتابة — القيمة اللي مش مسجّلة **بتتكتب برضه** + `extra._unregistered`
//     + UPSERT صامت في `log_value_alerts` (بعد الكتابة، مش قبلها). مفيش رفض
//     كتابة أبدًا. المفتاح الزوج (tool, type) — عشان login/logout بيتكتبوا
//     تحت pack_checker أو warehouse_ops_center حسب appId.
//   - ⚪ `check-log-values.mjs` اتستبدل بنسخة مصلَّحة: القديمة كانت بتدوّر
//     على `type:` بنقطتين بس فـ object shorthand (`{ tool, type }`) كان
//     بيعدّي في صمت. النسخة الجديدة بتمسك الشكل ده + المفتاح المحسوب
//     (`['type']:`) + spread + استثناء `tests/` من المسح. صفر تعديل منطقي —
//     الجرد الفعلي عدّى نظيف (٣ قيم مسجّلة · ٣ مستخدمة · exit 0).
//
// CHANGELOG v2.7.0:
//   - 🔴 §WHEREABOUTS — `complete_pack` بقى بيكتب `custom.package_whereabouts_s1`
//     أو `_s2` (حسب `stage`) بقيمة `Warehouse` — عهدة الطرد الفعلية وقت
//     التغليف (`ecommoda-order-lifecycle` §17 · Rule 17). قرار أحمد
//     15-09-2026: التغليف = «الطرد لسه في المخزن»، بغض النظر عن القناة اللي
//     هتشحن بيها بعدين (بوسطة أو مندوب) — يعني الحقل بيتكتب على **كل** أوردر
//     يتغلّف هنا، مش محصور في مناديب/شو روم بس زي ما كان موصوف في المهارة
//     وقت كتابتها (§2 من `package-whereabouts.md`). راجع `bosta-orders-shipped-scanner`
//     و`bosta-orders-returned-scanner` — الكتابة دي بقت طرف تلاتة من نفس القرار.
//   - 🟡 نداء `metafieldsSet` **منفصل** عن كتابة `packedBy`/`packingDate` —
//     فشل عهدة الطرد بيتحوّل لتحذير (`warnings[]`) مش حجب: الحقل ده تتبّع
//     عهدة إضافي، مش جزء من حارس التكرار الأساسي. `packageWhereabouts` بيترجع
//     في رد `complete_pack` وبيتسجّل جوّه `extra.packageWhereabouts` في D1.
//   - ✅ صفر تعديل على حارس الأهلية أو حارس «اتغلّف قبل كده» — الكتابة دي
//     إضافة بحتة بعد نجاح المسارين، وصفر أثر على قرارهم.
//
// CHANGELOG v2.6.0:
//   - 🔴 §ELIGIBILITY — حارس «الأوردر ده مؤهل للتغليف؟» على مسار السكان.
//     `analyzeStage` كانت بتجاوب على «S1 ولا S2؟» **بس**، وقاعدة الأهلية
//     (`isPrintedNotPacked` + الحالة + S2=EXCHANGE) كانت عايشة في
//     `get_ready_orders` لوحده. يعني مسار السكان مالوش أي حارس أهلية،
//     والنتيجة **حفرة بوشّين**:
//       ① أوردر مالوش بنود → «لا توجد منتجات نشطة» بلا أي سبب: الموظف
//          مش عارف هو اتشحن ولا اتلغى ولا اترجّع، والأداة **شايفة** الفرق
//          ومابتقولوش.
//       ② أوردر **عنده بنود** بس مش مؤهل (`New Order` · `Pending Edit` ·
//          `Cancelled` في الميتافيلد · `Confirmed` بس ما اتطبعش) → الشاشة
//          بتفتح والموظف بيغلّف. **صامت تمامًا** — ودي الأخطر.
//     `buildEligibility` بترجّع تلات مستويات — والفرق بينهم مين بياخد
//     القرار مش شدة اللون: `blocked` (مفيش شغل ممكن أصلاً) · `warn` (فيه
//     شغل بس محتاج مراجعة — بيكمّل بإقرار) · `ok`.
//   - 🔴 والحارس **سيرفر-سايد كمان** في `complete_pack` — نفس دالة
//     `get_order` بالحرف. حارس في الواجهة بس مش حارس (order-lifecycle
//     §1.5)، وده نفس الدرس اللي أنتج R3: تاب مفتوح من ساعة والأوردر اتلغى
//     في الوقت ده كان هيعدّي، لأن الواجهة حكمت على لقطة قديمة.
//   - 🔴 §PROFILE — «ملف الأوردر» بيترجّع في **كل** ردود `get_order` (نجاح
//     وفشل): الحالتان · وقت الطباعة · وقت التغليف · حالة الشحن والمالية ·
//     الإلغاء وسببه · المندوب والزون · و**كل** البنود بالكميات التلاتة
//     (`quantity` · `currentQuantity` · `fulfillableQuantity`).
//     التلاتة كانوا في `LI_FIELDS` **من قبل النسخة دي** — بيتحسبوا
//     ومابيتعرضوش، وهما اللي بيجاوبوا «ليه مفيش شغل هنا؟» بصريًا:
//     `2 → 2 → 0` اتشحنت · `2 → 0 → 0` اترجّعت أو اتلغت · `2 → 2 → 2` لسه للشحن.
//   - 🟡 حقول الاستعلام الجديدة كلها **scalar على نفس الـ order node** —
//     صفر connections، فالتكلفة على حدود شوبيفاي شبه صفر.
//     ⛔ و`customer` **مستبعَد عن قصد**: بيتطلّب `read_customers` وهي مش في
//     صلاحيات الأداة، وطلب حقل بره الصلاحيات بيرمي ACCESS_DENIED على
//     **الاستعلام كله** — يعني `get_order` كان هيقع بالكامل عشان خانة اسم.
//   - 🟡 `extra.eligibility` بيتكتب على **كل** صف `packed` (مش صفوف
//     التحذير بس — من غير خط أساس مفيش مقارنة)، و`extra.eligibilityAck`
//     بيتكتب **بس** لما الواجهة تبعته فعلاً: إقرار ما اتسألش عنه ومكتوب
//     في D1 = كذب في السجل.
//   - ⚠️ **التوافق مع الأداة المستقلة** (`Orders-Packing-Checker/index.html`):
//     الحقول **إضافة بس** — `ok`/`error`/`alreadyPacked` بالحرف. المستوى
//     `warn` بيرجّع `ok: true` فالأداة القديمة بتفتح الشاشة زي النهاردة،
//     و`blocked` بيرجّع `ok: false` فبتعرض توست بالسبب — **تشديد مقصود**،
//     لأن ده بالظبط الفشل ② فوق.
//   - ⚠️ الرفع minor: حقول جديدة في الرد + حجب حالات كانت بتعدّي. الهب
//     **معتمد عليها فعلاً** (نافذة التشخيص وبوابة الإقرار)، فـ `pack.min`
//     في `shared/shell.js` اترفع لـ `2.6.0` (Standards #29).
//
// CHANGELOG v2.5.0:
//   - 🔴 `appId` مقبول في `verify_employee` و`log_logout` — عشان
//     `Warehouse-Operations-Center` (الهب) يسجّل دخوله وخروجه تحت اسمه
//     `warehouse_ops_center` (`ecommoda-constants` §7) بدل ما يتسجّل
//     `pack_checker` وهو مش هو. الأفعال التشغيلية (`packed`) بتفضل تحت
//     `pack_checker` زي ما هي — ده الدخول بس.
//     · `AUTH_APPS` **قايمة بيضاء مقفولة**: `appId` جاي من العميل وجدول
//       `logs` مشترك بين كل الأدوات، فأي نص مقبول كان معناه صفوف يتيمة
//       بأي قيمة `tool` (نفس اللي عمله `write_external_log` في
//       `cod-payment-center-worker`).
//     · قيمة مش في القايمة بترجع للاسم الافتراضي **بدون خطأ** — الواجهة
//       القديمة مابتبعتش `appId` أصلاً، والرمي كان هيكسر الدخول عليها.
//   - ⚠️ الرفع minor مش patch: باراميتر مقبول جديد، والهب بيعتمد عليه
//     فعلاً (`WOC_WORKERS.pack.min = '2.5.0'`). Worker أقدم مش هيرجّع
//     خطأ — هيسجّل تحت `pack_checker` في صمت.
//
// CHANGELOG v2.4.0:
//   - 🔴 مدخل تالت: **سكانر تراكينج بوسطة**. `get_order` بقى بياخد
//     `?tracking=` كمان: بينادي `/deliveries/search` على بوسطة (قراءة
//     بحتة)، بيطلّع `businessReference` منها، بينضّفه بـ `cleanOrderName`
//     وبيكمّل **بنفس مسار الاسم بالحرف** — نفس `fetchOrderForPack` ونفس
//     `analyzeStage` ونفس `evaluatePackGuard`. **مفيش مسار تغليف تاني**:
//     مسار موازي كان معناه حارس «اتغلّف قبل كده» يفترق عن الأصلي، وده
//     بالظبط اللي أنتج R3.
//     · §BOSTA منقول حرفيًا من `Bosta-Orders-Shipped-Scanner` v3.3.0 —
//       ومعاه فخّ الـ '#' في `businessReference` (بدون `cleanOrderName`
//       كل أوردر بيترفض بـ«غير موجود على شوبيفاي») وقاعدة «الفشل بيرمي
//       مايترجعش قايمة فاضية» (مفتاح غلط ≠ شحنة غير موجودة).
//     · ⚠️ الكود ده بقى في **مكانين** — أي إصلاح على شكل رد بوسطة لازم
//       يتعمل في الريبوهين.
//   - 🟡 `ENV_REQUIRED.bosta` رجعت — بس المرة دي لأن الأداة بتنادي بوسطة
//     فعلاً. `BOSTA_API_KEY` **سر جديد مطلوب على الـ Worker**؛ من غيره
//     المدخل ده بيفشل برسالة باسم المتغيّر مش بـ«الشحنة غير موجودة».
//   - 🟡 `?action=diag` بقى بيفحص وجود `BOSTA_API_KEY` (وجود بس — مفيش
//     نداء فعلي لبوسطة برقم وهمي).
//
// CHANGELOG v2.2.0:
//   - 🔴 دمج أداة «أوردرات جاهزة للتغليف» (`Ready-to-Pack`) جوّه الأداة دي.
//     الأداتين بقوا **أداة واحدة**: الطابور بيتعرض تحت مربعات الإدخال في
//     نفس شاشة التغليف، فالموظف بيشوف اللي قدامه وبيسكن من غير ما يفتح
//     تبويبة تانية. الـ endpoint `get_ready_orders` اتنقل حرفيًا من
//     `ready-to-pack-worker` v2.1.0 مع كل حراسه:
//       · `isPrintedNotPacked` — «اتطبع **بعد** آخر تغليف؟» مش «متملّي
//         ولا فاضي»، والمقارنة بـ `new Date()` مش نصوص (R2-أ هناك)
//       · `classifyS2Subtype` — أحدث دورة بس + شرط الكمية الحيّة على بنود
//         الاستبدال الرسمية (R2-ب/ج هناك)، و**بدون** `refundedIds` (R1)
//       · `classifyS2Batch` — تزامن محدود `S2_CONCURRENCY`، والفشل
//         بيترجع في `s2Failed` + `partial:true` مش بيتبلع
//       · `s2Truncated` — «صنّفنا بس مش شايفين كل حاجة» ≠ `s2Failed`
//     ⚠️ الأداتين كانوا بيقروا نفس الميتافيلدات بنفس المنطق من ملفين
//     منفصلين. الدمج بيشيل مصدر التعتيق ده: `classifyS2Subtype` بقت
//     **نسخة واحدة** في الملف ده (R1 اتعمل في `pack_checker` v1.5.0
//     واتكرر في `ready_to_pack` لحد v2.1.0 — بالظبط عشان كانوا اتنين).
//   - 🟡 `MAX_PAGES` بتاع الطابور اسمه `READY_MAX_PAGES` — الملف فيه
//     `MAX_PAGES = 10` بتاع تصفيح أوردر التغليف الواحد، ودول رقمين
//     بمعنيين مختلفين تمامًا (صفحات أوردر واحد مقابل صفحات قايمة).
//   - 🟡 `?action=diag` بقى بيفحص `read_returns` كمان — الطابور بيعتمد
//     على `returns` في تصنيف S2، وكانت الصلاحية مطلوبة أصلاً للتغليف.
//
// CHANGELOG v2.1.0:
//   - 🔴 R3 — `complete_pack` بقى بيتحقق من شوبيفاي قبل أي كتابة. كان
//     بياخد `stage` و`items` من الطلب وبيكتب على طول، وحارس «اتغلّف قبل
//     كده» كان في `get_order` **بس** — يعني الحارس كله في العميل، وتاب
//     قديم أو ضغطة مزدوجة أو جهاز تاني بيعدّي عليه («التحقق في العميل بس
//     مش تحقق» — order-lifecycle §1.5). دلوقتي:
//       · الأوردر بيتقرا من شوبيفاي، و`stage` بيتحسب بـ `analyzeStage`
//         (أي stage جاي من العميل بيتجاهل تمامًا)
//       · الحارس اتفصل في `§PACK::evaluatePackGuard` — **دالة واحدة**
//         بينادها `get_order` و`complete_pack`، فمستحيل يفترقوا
//       · اتغلّف والبنود ما اتغيّرتش → 409 + `conflict: true`
//       · اتغلّف والبنود اتغيّرت وبدون سبب → 409 + `requiresReason: true`
//       · البصمة والملخّص المخزّنين بقوا من **بنود السيرفر** مش العميل —
//         بنود عميل قديمة كانت هتخزّن بصمة قديمة وتدي كشف تغيير كاذب بعدين
//       · بنود العميل مختلفة عن السيرفر → تحذير «الأوردر اتعدّل بين ما
//         فتحته وما ضغطت تم» (العملية بتكمل ببنود السيرفر)
//       · تعارض/التباس في `analyzeStage` بيتسجّل كتحذير مع الصف
//     دليل من D1: تلات أوردرات اتغلّفوا مرتين في نفس المرحلة خلال دقايق —
//     #43277 (100ث) · #45227 S1→S1 (168ث) · #47507 S1→S1 (434ث).
//     التكلفة: استعلام قراءة إضافي واحد لكل نداء.
//     (مراجعة 03-09-2026 · R3 · بيقفل بند ٨ في قرارات أحمد)
//   - 🟡 R11 — `ENV_REQUIRED` اتنضّفت من مجموعتَي `bosta` و`stock` (بقايا
//     قالب — الأداة مش بتنادي بوسطة ومش أداة مخزون، والمتغيّرين مش في
//     `wrangler.toml`). `assertEnv(env,'stock')` بالسهو كان هيفشل برسالة
//     مضلّلة. (مراجعة 03-09-2026 · R11)
//   - 🟡 R13 — fallback الـ CORS في `json()` بقى `ALLOWED_ORIGINS[0]` بدل
//     `'*'`. فرع ميّت دلوقتي، بس التناقض كان بيخلّي أي استدعاء مستقبلي من
//     غير `request` يفتح wildcard في أداة كتابة. (مراجعة 03-09-2026 · R13)
//   - 🟠 R6 — حارس `WORKER_SECRET` الغايب قبل فحص المصادقة. من غيره
//     `Bearer ${env.WORKER_SECRET}` بيتقيّم للنص الحرفي "Bearer undefined"
//     لو السيكرت اتنسي أو النسخة اتنشرت بدون Promote — فأي طلب بالرأس ده
//     كان بيعدّي المصادقة. الرد بقى 500 برسالة صريحة + step:'env'.
//     (مراجعة 03-09-2026 · R6 · نفس حارس logistics-control-center-worker)
//
// CHANGELOG v2.0.0:
//   - shopifyGQL استُبدلت بالنسخة القياسية الكاملة (worker-builder Step 5A ①):
//     كانت `return res.json()` — بترجّع 401/429/5xx كأنها رد سليم
//   - getAccessToken: فحص resp.ok + جسم JSON بدل urlencoded
//   - كل ميوتيشن بتعدّي التلات فحوصات: top-level → userErrors → تأكيد الـ payload
//     (tagsAdd بقت بتطلب node.tags وبتتأكد إن الـ tag موجود فعلاً بعد الكتابة)
//   - assertEnv() قبل أي نداء شوبيفاي — متغيّر ناقص بيوقف العملية باسمه
//   - فشل D1 بقى logged:false مش 500 كذّاب على عملية تمّت فعلاً (Step 5A ⑦)
//   - الـ UPDATE بعد writeLog بقى بيتحقق من meta.changes — الأعمدة الأربعة
//     ماعادش ممكن تفضل NULL في السكوت
//   - نتيجة complete_pack بقت تلات حالات: success / warning / error + actions[]
//   - كشف التغيير بقى على extra.fingerprint المخزّن (مصدر ماشين-ريدابل)،
//     وتحليل نص `items` بقى fallback للصفوف القديمة بس
//   - pagination حقيقي لـ lineItems و returns — والقصّ المتبقّي بيترجع
//     كـ truncated بدل ما يعدّي بصمت
//   - حذف 'Printed' من S1_VALUES/S2_VALUES — مش قيمة موجودة في choice list
//     (ecommoda-order-lifecycle §S1/§S2)
//   - كميات الاستبدال بقت من نفس مصدر الحقيقة (fulfillableQuantity) لما
//     القطعة موجودة في lineItems — كانت بتختلف حسب أنهي حلقة سبقت
//   - endpointان إلزاميان: ?action=diag و ?action=get_config (Step 5A ⑨)
//   - فلاتر السجل بقت قوايم (employees/types) + dateFrom/dateTo عبر
//     buildLogFilterSQL، وget_logs_export بيرجّع cap/total/truncated
//   - ALLOWED_ORIGINS: حذف الدومين المهجور ecommoda24.github.io
//     (كان ALLOWED_ORIGINS[0] يعني قيمة الـ fallback نفسها)
//
// CHANGELOG v1.5.0:
//   - BUGFIX: حذف refundedIds بالكامل من classifyOrderItems
//   - الاعتماد بالكامل على fulfillableQuantity كمصدر الحقيقة الوحيد
// CHANGELOG v1.4.0:
//   - BUGFIX: storedItems + packingDateTime في responses الـ alreadyPacked
// CHANGELOG v1.3.0:
//   - استبدال منطق كشف التغيير: بدل editCount → items fingerprint
// ══════════════════════════════════════════════════════════════

const TOOL_NAME      = 'pack_checker';
const WORKER_VERSION = '2.13.0';
// ecommoda-constants §1 — مصدر واحد للإصدار: shopifyGQL و diagShopifyApp بيقروا الثابت ده.
const SHOPIFY_API_VERSION = '2026-10';

// ─── §CONSTANTS::authApps — مين مسموح له يسجّل دخوله على الـ Worker ده ───
//
// 🔴 **الـ Worker ده بقى يخدم واجهة واحدة بس من v2.7.3 — الأداة المستقلة.**
//    `Warehouse-Operations-Center` (الهب) كان بيسجّل دخوله وخروجه هنا تحت
//    `appId: 'warehouse_ops_center'`، وده اتشال: الهب بقى ليه Worker دخول
//    مستقل بتاعه (`warehouse-operations-center-worker`) — نفس شكل
//    `Delivery-COD-Operations-Center`. السبب: أكبر Worker شغل في المخزن
//    مايبقاش هو نقطة الفشل الوحيدة لدخول الهب كله.
//
// 🔴 **قايمة بيضاء مقفولة، مش قبول لأي نص.** `appId` جاي من العميل، وجدول
//    `logs` **مشترك بين الـ ٣٠ أداة**. من غير القايمة دي أي طلب معاه السر
//    يقدر يكتب صفوف بأي قيمة `tool` — وده بالظبط اللي عمله `write_external_log`
//    في `cod-payment-center-worker` (اتشال في v3.3.0 بعد ما سمح بصفوف يتيمة).
const AUTH_APPS = new Set([TOOL_NAME]);

// قيمة مش في القايمة بترجع للاسم الافتراضي **بدون خطأ** — الواجهة القديمة
// مابتبعتش `appId` أصلاً، ورمي خطأ هنا كان هيكسر الدخول عليها.
function resolveAuthTool(appId) {
  return AUTH_APPS.has(appId) ? appId : TOOL_NAME;
}

// ─── §CONSTANTS::ready — ثوابت طابور «جاهز للتغليف» (مدموجة من ready_to_pack) ───
// سقف صفحات الـ pagination على قايمة الطابور — 250 أوردر للصفحة. الوضع
// الطبيعي صفحة واحدة؛ السقف عشان endCursor عالق مايتحوّلش للوب لحد حد CPU.
// ⚠️ **مش** نفس `MAX_PAGES` اللي تحت في §PACK — دي صفحات **قايمة أوردرات**،
//    وديك صفحات **بنود أوردر واحد**. الرقمين مالهمش علاقة ببعض.
const READY_MAX_PAGES = 20;

// حد التزامن عند تصنيف S2 في الطابور. التزامن المفتوح (Promise.all على
// المصفوفة كلها) بيولّد THROTTLED من شوبيفاي، واللي بدوره كان بيتحوّل
// لأوردرات ناقصة في القايمة.
const S2_CONCURRENCY = 4;

// ─── §CONSTANTS::pick — مانفست التجهيز (v2.11.0) ───
// حد الأوردرات في النداء الواحد، وتزامن الجلب. الاستعلام هنا أتقل من
// READY_DETAIL_QUERY (فيه SKU والباركود والخيارات) فالتزامن أقل من
// S2_CONCURRENCY عن قصد — THROTTLED بيتحوّل لأوردرات ناقصة في المانفست.
const PICK_MAX_ORDERS  = 40;
const PICK_CONCURRENCY = 3;

// ─── §CONSTANTS::bosta — مدخل ثالث: سكانر تراكينج بوسطة (v2.4.0) ───
// الأداة **مش** بتكتب أي حاجة على بوسطة — النداء الوحيد قراءة بحتة
// (`/deliveries/search`) عشان نحوّل رقم التتبع لرقم أوردر على شوبيفاي،
// وبعدها الطريق هو نفس طريق السكانر العادي حرف بحرف.
const BOSTA_API_BASE = 'https://app.bosta.co/api/v2';

// ══════════════════════════════════════════════════════════════
// §CORS
// أداة كتابة (ميتافيلدات + tags على أوردرات حية) → Option B صارمة
// ══════════════════════════════════════════════════════════════
const ALLOWED_ORIGINS = [
  'https://ecommoda-dev.github.io',
];
function getCORS(request) {
  const origin  = request.headers.get('Origin') || '';
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin':  allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}

// ══════════════════════════════════════════════════════════════
// §HELPERS
// ══════════════════════════════════════════════════════════════
function json(data, status = 200, request = null) {
  const headers = { 'Content-Type': 'application/json' };
  // R13: الـ fallback بيبقى ALLOWED_ORIGINS[0] — مش '*'. الفرع ده كود ميّت
  // دلوقتي (كل النداءات بتمرّر request)، بس التناقض كان بيخلّي أي استدعاء
  // مستقبلي من غير `request` يفتح wildcard في **أداة كتابة** على أوردرات حيّة.
  Object.assign(headers, request ? getCORS(request) : { 'Access-Control-Allow-Origin': ALLOWED_ORIGINS[0] });
  return new Response(JSON.stringify(data), { status, headers });
}

// ─── §HELPERS::assertEnv ───
// متغير ناقص لازم يوقف العملية برسالة باسمه.
// ⚠️ المجموعات المتاحة هنا لازم تبقى **اللي الأداة بتستخدمها فعلاً**.
//    مجموعتَي `bosta` و`stock` كانوا بقايا من قالب `ecommoda-worker-builder`
//    والأداة مش بتنادي بوسطة ومش أداة مخزون — والمتغيّرين مش في
//    `wrangler.toml` أصلاً (وصح إنهم مش موجودين). أي `assertEnv(env,'stock')`
//    بالسهو كان هيفشل برسالة مضلّلة عن متغيّر مالوش لازمة. (R11)
//    ⚠️ `bosta` **رجعت** في v2.4.0 — بس المرة دي لأن الأداة بقت بتنادي
//    بوسطة فعلاً من مدخل «ماسح باركود بوسطة» (`get_order?tracking=`).
//    و`BOSTA_API_KEY` سر لازم يتضاف على الـ Worker، وإلا المدخل ده بيفشل
//    **برسالة باسم المتغيّر** مش بـ«الشحنة غير موجودة».
const ENV_REQUIRED = {
  shopify: ['SHOP_DOMAIN', 'CLIENT_ID', 'CLIENT_SECRET'],
  bosta:   ['BOSTA_API_KEY'],
};

function assertEnv(env, ...groups) {
  const missing = [];
  for (const g of groups) {
    for (const key of (ENV_REQUIRED[g] || [])) {
      if (env[key] === undefined || env[key] === null || String(env[key]).trim() === '') missing.push(key);
    }
  }
  if (!env.DB) missing.push('DB (D1 binding)');
  if (missing.length) {
    throw new Error(
      `متغيرات ناقصة في الـ Worker: ${missing.join('، ')} — ضِفها من ` +
      `Dashboard → Settings → Variables ثم Promote النسخة. (شغّل ?action=diag)`
    );
  }
}

// ─── §HELPERS::secretFingerprint — بصمة قصيرة للسر ───
// الغرض: التأكد إن كل أعضاء مجموعة `warehouse_ops` شايلين **نفس** القيمة
// (order-printer-worker · orders-packing-checker-worker · order-item-remover-worker).
// الطول لوحده مش كافي — سرّين مختلفين بنفس الطول شكلهم واحد في diag.
// ⚠️ ٨ خانات hex من SHA-256 لسر عشوائي ٣٢ بايت مش قابلة لاسترجاع القيمة.
//    وبتكشف بالظبط الحالتين اللي بتوقّعوا الناس:
//    ① عضو لسه على السر القديم   ② السر اتغيّر والـ Promote ما اتعملش
async function secretFingerprint(secret) {
  if (!secret) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return [...new Uint8Array(buf)].slice(0, 4)
    .map(b => b.toString(16).padStart(2, '0')).join('');
}

// ══════════════════════════════════════════════════════════════
// §SHARED — copy verbatim — never modify
// EcomModa D1 Pattern v1.3.0
// ══════════════════════════════════════════════════════════════

async function verifyEmployee(db, username, pin) {
  const row = await db.prepare(
    'SELECT display_name, is_active FROM employees WHERE username = ? AND pin = ?'
  ).bind(username, pin).first();

  if (!row) return null;

  if (!row.is_active) {
    throw new Error('الحساب موقوف — تواصل مع المسؤول');
  }

  db.prepare('UPDATE employees SET last_login = ? WHERE username = ?')
    .bind(new Date().toISOString(), username)
    .run()
    .catch(() => {});

  return row.display_name;
}

async function checkEmployee(db, username) {
  const row = await db.prepare(
    'SELECT is_active, pin FROM employees WHERE username = ?'
  ).bind(username).first();

  if (!row) return { exists: false, hasPin: false, isActive: false };
  return {
    exists:   true,
    hasPin:   !!row.pin,
    isActive: !!row.is_active,
  };
}

async function registerPin(db, username, pin) {
  const row = await db.prepare(
    'SELECT pin, is_active FROM employees WHERE username = ?'
  ).bind(username).first();

  if (!row)           throw new Error('اسم المستخدم غير موجود');
  if (!row.is_active) throw new Error('الحساب موقوف — تواصل مع المسؤول');
  if (row.pin)        throw new Error('هذا المستخدم مسجّل بالفعل — تواصل مع المسؤول لإعادة الضبط');

  await db.prepare('UPDATE employees SET pin = ? WHERE username = ?')
    .bind(pin, username)
    .run();

  return true;
}

// ════════════════════════════════════════════════════════════
// §LOG-REG — الحارس الديناميكي لقيم اللوج (الطبقة ٥)
// ════════════════════════════════════════════════════════════
// قطعة الأداة دي بس من log-values.json اللي جنبها — بتتحدّث معاه في نفس
// الـ commit. `resolveAuthTool()` هنا دايمًا بترجع TOOL_NAME من v2.7.3
// (AUTH_APPS فيها اسم واحد بس بعد ما appId بتاع الهب اتشال)، فمفيش قيمة
// tool تانية ممكن تتكتب من الكود ده فعليًا.
const LOG_REGISTRY = {
  pack_checker: new Set(['login', 'logout', 'packed']),
};

const isRegisteredLogValue = (tool, type) => !!LOG_REGISTRY[tool]?.has(type);

// UPSERT على (source_tool, tool, type) — صف واحد لكل قيمة، hits بيعدّ.
// الحدث الكامل مش بيضيع: الصف الأصلي موجود في logs وعليه _unregistered،
// والجدول ده فهرس مش سجل تاني — عشان كده dedupe مش صف لكل حدث.
const LOG_ALERT_SQL = `
  INSERT INTO log_value_alerts
    (source_tool, tool, type, first_seen, last_seen, hits,
     worker_version, sample_order_name, sample_employee, sample_notes)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(source_tool, tool, type) DO UPDATE SET
    last_seen         = excluded.last_seen,
    hits              = log_value_alerts.hits + excluded.hits,
    worker_version    = excluded.worker_version,
    sample_order_name = excluded.sample_order_name,
    sample_employee   = excluded.sample_employee,
    sample_notes      = excluded.sample_notes,
    status            = CASE WHEN log_value_alerts.status = 'ignored'
                             THEN 'ignored' ELSE 'open' END
`;

// فشل التنبيه ممنوع يأثر على أي حاجة — try/catch صامت. بتجمّع التكرار
// جوّه نفس الدفعة في صف واحد (hits) قبل ما تكتب.
async function noteUnregisteredLogValues(db, entries) {
  const byPair = new Map();
  for (const e of entries) {
    const key = `${e.tool}\u0000${e.type}`;
    const acc = byPair.get(key);
    if (acc) { acc.hits++; continue; }
    byPair.set(key, { entry: e, hits: 1 });
  }
  const now = new Date().toISOString();
  for (const { entry, hits } of byPair.values()) {
    try {
      await db.prepare(LOG_ALERT_SQL).bind(
        TOOL_NAME, entry.tool ?? '(بدون tool)', entry.type ?? '(بدون type)',
        now, now, hits, WORKER_VERSION ?? null,
        entry.orderName ?? null, entry.employee ?? null,
        entry.notes ? String(entry.notes).slice(0, 200) : null,
      ).run();
    } catch (e) { /* متعمّد: التنبيه فهرس، وفشله أهون من تعطيل الأداة */ }
  }
}

async function writeLog(db, entry) {
  const unregistered = !isRegisteredLogValue(entry.tool, entry.type);
  const extra = unregistered
    ? { ...(entry.extra || {}), _unregistered: true }
    : entry.extra;

  await db.prepare(`
    INSERT INTO logs
      (timestamp, tool, type, employee, order_id, order_name,
       sku, product_title, delta, value_before, value_after, notes, extra)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    entry.timestamp    ?? new Date().toISOString(),
    entry.tool,
    entry.type,
    entry.employee     ?? null,
    entry.orderId      ?? null,
    entry.orderName    ?? null,
    entry.sku          ?? null,
    entry.productTitle ?? null,
    entry.delta        ?? null,
    entry.valueBefore  ?? null,
    entry.valueAfter   ?? null,
    entry.notes        ?? null,
    extra ? JSON.stringify(extra) : null
  ).run();

  if (unregistered) await noteUnregisteredLogValues(db, [entry]);   // بعد الكتابة، مش قبلها
}

const LOG_EXPORT_MAX = 2000;   // سقف التصدير — بيرجع للواجهة كـ `cap`

function buildLogFilterSQL(select, {
  tool      = null,
  employee  = null, employees = null,
  type      = null, types     = null,
  search    = null,
  dateFrom  = null, dateTo    = null,
} = {}) {
  let sql = `${select} FROM logs WHERE type NOT IN ('login','logout')`;
  const b = [];

  const emps = Array.isArray(employees) && employees.length ? employees : (employee ? [employee] : []);
  const typs = Array.isArray(types)     && types.length     ? types     : (type     ? [type]     : []);

  if (tool) { sql += ' AND tool = ?'; b.push(tool); }
  if (emps.length) {
    sql += ` AND employee IN (${emps.map(() => '?').join(',')})`; b.push(...emps);
  }
  if (typs.length) {
    sql += ` AND type IN (${typs.map(() => '?').join(',')})`; b.push(...typs);
  }
  if (search) {
    sql += ' AND (order_name LIKE ? OR notes LIKE ?)';
    b.push(`%${search}%`, `%${search}%`);
  }
  if (dateFrom) { sql += ' AND substr(timestamp, 1, 10) >= ?'; b.push(dateFrom); }
  if (dateTo)   { sql += ' AND substr(timestamp, 1, 10) <= ?'; b.push(dateTo); }

  return { sql, b };
}

async function getLogs(db, { limit = 100, offset = 0, sortBy, sortDir, ...filters } = {}) {
  const { sql, b } = buildLogFilterSQL('SELECT *', filters);
  const q = sql + orderByClause(sortBy, sortDir) + ' LIMIT ? OFFSET ?';
  return (await db.prepare(q)
    .bind(...b, Math.min(limit, 100), Math.max(offset, 0)).all()).results;
}

// ⚠️ قائمة **مقفولة** — القيمة جاية من العميل وبتتلزق في نص SQL مباشرةً
//    (ORDER BY مابيقبلش bind). أي قيمة بره القايمة بترجع للافتراضي بدون خطأ.
//    `Object.hasOwn` مش `LOG_SORT_COLUMNS[key]` لوحدها — مفتاح زي `constructor`
//    كان هيرجّع دالة بتتلزق في الـ SQL.
const LOG_SORT_COLUMNS = {
  date: 'timestamp', time: 'timestamp', employee: 'employee', orderName: 'order_name',
  type: 'type', result: `json_extract(extra, '$.result')`,
};

// الافتراضي (من غير sortBy/sortDir) = `timestamp DESC, id DESC` — نفس ترتيب ما قبل
// v2.13.0 + كاسر تعادل. 🔴 كاسر التعادل إلزامي: من غيره صفوف نفس القيمة بترتيب
// عشوائي بين الصفحات، والصف الواحد ممكن يظهر في صفحتين أو مايظهرش خالص.
function orderByClause(sortBy, sortDir) {
  const key = String(sortBy || '');
  const col = Object.hasOwn(LOG_SORT_COLUMNS, key) ? LOG_SORT_COLUMNS[key] : 'timestamp';
  const dir = String(sortDir || '').toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  return col === 'timestamp' ? ` ORDER BY timestamp ${dir}, id ${dir}`
                             : ` ORDER BY ${col} ${dir}, timestamp DESC, id DESC`;
}

async function getLogsCount(db, filters = {}) {
  const { sql, b } = buildLogFilterSQL('SELECT COUNT(*) as total', filters);
  const row = await db.prepare(sql).bind(...b).first();
  return row?.total ?? 0;
}

async function getLogsExport(db, filters = {}) {
  const { sql, b } = buildLogFilterSQL('SELECT *', filters);
  // ⚠️ التصدير والعدّ **بيتجاهلوا الترتيب عن قصد** (worker-builder shared-functions).
  const q = sql + ' ORDER BY timestamp DESC LIMIT ?';
  return (await db.prepare(q).bind(...b, LOG_EXPORT_MAX).all()).results;
}

function logParamsFrom(url, tool) {
  const csv = (k) => (url.searchParams.get(k) || '')
    .split(',').map(s => s.trim()).filter(Boolean);
  const employees = csv('employees'), types = csv('types');
  return {
    tool,
    employees: employees.length ? employees : null,
    employee:  url.searchParams.get('employee') || null,
    types:     types.length ? types : null,
    type:      url.searchParams.get('type')     || null,
    search:    url.searchParams.get('search')   || null,
    dateFrom:  url.searchParams.get('dateFrom') || null,
    dateTo:    url.searchParams.get('dateTo')   || null,
  };
}

// ══════════════════════════════════════════════════════════════
// END SHARED BLOCK
// ══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════
// §BOSTA — مدخل «ماسح باركود بوسطة» (v2.4.0)
//
// ⚠️ **قراءة بحتة، ومنقولة حرفيًا من `Bosta-Orders-Shipped-Scanner`
//    v3.3.0** (§BOSTA::bostaSearch · extractDeliveries · cleanOrderName).
//    الأداة دي مابتكتبش على بوسطة ومابتغيّرش أي حالة هناك — النداء
//    الوحيد هو `/deliveries/search` عشان نطلّع `businessReference`
//    (رقم الأوردر على شوبيفاي) من رقم التتبع، وبعدها الطريق هو نفس
//    طريق سكانر شوبيفاي: `get_order` بالاسم، نفس التصنيف ونفس الحارس.
//
// ⚠️ **الكود ده موجود في مكانين دلوقتي** — هنا وفي ريبو
//    `Bosta-Orders-Shipped-Scanner`. أي إصلاح على `STATE_MAP` أو على
//    شكل رد بوسطة لازم يتعمل في **الاتنين**؛ نفس الخطر المكتوب في
//    CLAUDE.md عن `classifyS2Subtype`. الاختلاف الوحيد المقبول إن
//    الأداة دي مابتستخدمش `STATE_MAP` في أي قرار — العرض بس.
// ══════════════════════════════════════════════════════════════

// حالات بوسطة — **للعرض بس** في الأداة دي. مفيش أي قرار متوقّف عليها:
// الانتقال المسموح بيتحدّد من شوبيفاي (analyzeStage) زي أي سكان تاني.
const BOSTA_STATE_MAP = {
  10:  'Pickup requested',
  11:  'Waiting for route',
  20:  'Route Assigned',
  21:  'Picked up from business',
  22:  'Picking up from consignee',
  23:  'Picked up from consignee',
  24:  'Received at warehouse',
  25:  'Fulfilled',
  30:  'In transit between Hubs',
  40:  'Picking up',
  41:  'Picked up',
  45:  'Delivered',
  46:  'Returned to business',
  47:  'Exception',
  48:  'Terminated',
  49:  'Canceled',
  60:  'Returned to stock',
  100: 'Lost',
  101: 'Damaged',
  102: 'Investigation',
  103: 'Awaiting your action',
  104: 'Archived',
  105: 'On hold',
};

// ─── §BOSTA::cleanOrderName ───
// ⚠️ `businessReference` بتيجي من بوسطة بالـ '#' أحيانًا وبدونه أحيانًا،
//    وممكن تيجي بمسافات. الباج ده (v2.0.0 في الأداة التانية) كان بيخلّي
//    **كل** أوردر يترفض بـ «غير موجود على شوبيفاي».
function cleanOrderName(v) {
  return String(v || '').trim().replace(/^#/, '');
}

// ─── §BOSTA::bostaSearch ───
// ⚠️ ممنوع `if (!res.ok) return []` أو `catch (_) {}` هنا — الاتنين
//    بيحوّلوا «مفتاح غلط / بوسطة واقعة» لـ «الشحنة غير موجودة»، وهي
//    رسالة كاذبة بتخلي الموظف يسيب شحنة موجودة فعلاً. الفشل بيرمي.
async function bostaSearch(env, trackingNumbers) {
  let res, text;
  try {
    res = await fetch(`${BOSTA_API_BASE}/deliveries/search`, {
      method:  'POST',
      headers: { Authorization: env.BOSTA_API_KEY, 'Content-Type': 'application/json' }, // ✅ من غير "Bearer"
      body: JSON.stringify({ trackingNumbers: trackingNumbers.map(String), limit: trackingNumbers.length }),
    });
    text = await res.text();
  } catch (e) {
    throw new Error(`فشل الاتصال ببوسطة — ${e.message}`);
  }

  if (!res.ok) {
    throw new Error(
      `بوسطة ردّت HTTP ${res.status}` +
      (res.status === 401 || res.status === 403 ? ' (مفتاح BOSTA_API_KEY غلط أو منتهي)' : '') +
      ` — ${text.slice(0, 160)}`
    );
  }

  let data;
  try { data = JSON.parse(text); }
  catch { throw new Error(`رد بوسطة مش JSON صالح — ${text.slice(0, 160)}`); }

  return extractBostaDeliveries(data);
}

// بوسطة بترجّع أربع أشكال مختلفة للرد — الأربعة لازم يتعاملوا
function extractBostaDeliveries(raw) {
  if (Array.isArray(raw?.data?.deliveries)) return raw.data.deliveries;
  if (Array.isArray(raw?.data))             return raw.data;
  if (Array.isArray(raw?.deliveries))       return raw.deliveries;
  if (raw?.trackingNumber)                  return [raw];
  return [];
}

// ─── §BOSTA::resolveTrackingToOrderName ───
// رقم تتبع واحد → اسم أوردر على شوبيفاي (بدون '#').
// بيرمي برسالة واضحة في كل حالة فشل — «مالقيناهاش» و«معرفناش نسأل»
// **مش نفس الحاجة**، والاتنين مش «الأوردر مش موجود».
async function resolveTrackingToOrderName(env, tracking) {
  const tn = String(tracking || '').trim();
  if (!tn) throw new Error('رقم التتبع فاضي');

  const deliveries = await bostaSearch(env, [tn]);
  const d = deliveries.find(x => String(x.trackingNumber || '') === tn) || deliveries[0];
  if (!d) throw new Error(`رقم التتبع ${tn} مش موجود على بوسطة`);

  const orderName = cleanOrderName(d.businessReference);
  if (!orderName)
    throw new Error(`شحنة ${tn} موجودة على بوسطة بس من غير رقم أوردر (businessReference فاضي)`);

  return {
    orderName,
    trackingNumber: String(d.trackingNumber || tn),
    bostaType:      String(d.type?.value || d.type || ''),
    bostaState:     BOSTA_STATE_MAP[d.state?.code] || d.state?.value || '',
  };
}

// ══════════════════════════════════════════════════════════════
// §SHOPIFY
// ══════════════════════════════════════════════════════════════

// 🔴 **retry/backoff — نفس انضباط `shopifyGQL` بالحرف (قرار أحمد 19-09-2026 ·
//    §٨② في `docs/query-cost-experiment.md` بريبو الهب `Warehouse-Operations-
//    Center`).** كانت محاولة واحدة بس، بينما `shopifyGQL` عندها ٣ محاولات
//    وbackoff. السبب: الخمس Workers (الطابعة · التغليف · تسليمات بوسطة ·
//    تسليمات المكتب · استلام المرتجعات) بتشارك **نفس الـ Custom App** —
//    قرار ثابت. لما الشاشة الرئيسية بتحمّل الخمس طوابير بالتوازي، الخمسة
//    بيطلبوا توكن OAuth **متزامن**، وفشل ٤٢٩ لحظي عابر كان بيتحوّل فورًا
//    لفشل كامل بدل ما يتعافى.
// اسم الثابت مقصود (worker-builder ⑯ ②) — وصفة الجرد W-oauth-no-retry بتدوّر عليه
// بالاسم، و`MAX_ATTEMPTS` بتاعة shopifyGQL في نفس الملف.
const OAUTH_MAX_ATTEMPTS = 3;

async function getAccessToken(env) {
  let lastErr = null;

  for (let attempt = 1; attempt <= OAUTH_MAX_ATTEMPTS; attempt++) {
    let resp, text;
    try {
      resp = await fetch(
        `https://${env.SHOP_DOMAIN}/admin/oauth/access_token`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_id:     env.CLIENT_ID,
            client_secret: env.CLIENT_SECRET,
            grant_type:    'client_credentials',
          }),
        }
      );
      text = await resp.text();
    } catch (e) {
      lastErr = new Error(`OAuth: فشل الاتصال بشوبيفاي — ${e.message}`);
      if (attempt < OAUTH_MAX_ATTEMPTS) { await new Promise(r => setTimeout(r, 400 * attempt)); continue; }
      throw lastErr;
    }

    if (!resp.ok) {
      const retriable = resp.status === 429 || resp.status >= 500;
      lastErr = new Error(`OAuth failed: ${resp.status} — ${text.slice(0, 180)}`);
      if (retriable && attempt < OAUTH_MAX_ATTEMPTS) { await new Promise(r => setTimeout(r, 700 * attempt)); continue; }
      throw lastErr;
    }

    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error(`OAuth: رد شوبيفاي مش JSON صالح — ${text.slice(0, 180)}`); }
    if (!data.access_token) throw new Error('No access_token in response');
    return data.access_token;
  }
  throw lastErr || new Error('OAuth: فشل غير معروف');
}

// ─── §SHOPIFY::shopifyGQL — العقد الإلزامي، منسوخة كما هي ───
// أي فشل بيترمي. مفيش رد بيعدّي وهو فاشل:
//   ① فشل شبكة  ② HTTP status  ③ رد مش JSON  ④ data.errors  ⑤ data فاضية
// ⚠️ تكلفة الاستعلام (worker-builder ⑮): الرصيد المتبقي (`throttleStatus`) و«النداء
//    ده كلّف كام» (`actualQueryCost`) رقمين مختلفين — الاتنين بيتعرضوا في diag.
//    للقياس بس، صفر اعتماد من الواجهة. `costLog` اختياري (مصفوفة بتتملّي لكل نداء).
let _lastThrottle = null, _lastQueryCost = null;

async function shopifyGQL(env, token, query, variables = {}, opName = 'shopify', costLog = null) {
  const MAX_ATTEMPTS = 3;
  let lastErr = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let resp, text;
    try {
      resp = await fetch(`https://${env.SHOP_DOMAIN}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
        body:    JSON.stringify({ query, variables }),
      });
      text = await resp.text();
    } catch (e) {
      lastErr = new Error(`${opName}: فشل الاتصال بشوبيفاي — ${e.message}`);
      if (attempt < MAX_ATTEMPTS) { await new Promise(r => setTimeout(r, 400 * attempt)); continue; }
      throw lastErr;
    }

    if (!resp.ok) {
      const retriable = resp.status === 429 || resp.status >= 500;
      lastErr = new Error(`${opName}: شوبيفاي ردّت HTTP ${resp.status} — ${text.slice(0, 180)}`);
      if (retriable && attempt < MAX_ATTEMPTS) { await new Promise(r => setTimeout(r, 700 * attempt)); continue; }
      throw lastErr;
    }

    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error(`${opName}: رد شوبيفاي مش JSON صالح — ${text.slice(0, 180)}`); }

    if (Array.isArray(data.errors) && data.errors.length) {
      const codes = data.errors.map(e => e?.extensions?.code).filter(Boolean);
      lastErr = new Error(
        `${opName}: ${data.errors.map(e => e.message).join(' | ')}` +
        (codes.length ? ` [${codes.join(',')}]` : '')
      );
      if (codes.includes('THROTTLED') && attempt < MAX_ATTEMPTS) {
        await new Promise(r => setTimeout(r, 1200 * attempt)); continue;
      }
      throw lastErr;
    }

    if (!data.data) throw new Error(`${opName}: رد شوبيفاي بدون data — ${text.slice(0, 180)}`);

    if (data.extensions?.cost) {
      const c = data.extensions.cost;
      if (c.throttleStatus) _lastThrottle = c.throttleStatus;
      _lastQueryCost = { op: opName, requested: c.requestedQueryCost ?? null, actual: c.actualQueryCost ?? null };
      if (costLog) costLog.push({ op: opName, requested: c.requestedQueryCost ?? null, actual: c.actualQueryCost ?? null });
    }
    return data;
  }
  throw lastErr || new Error(`${opName}: فشل غير معروف`);
}

// ─── §DIAG::shopifyApp — سطرين إلزاميين في `?action=diag` (worker-builder ⑨) ───
// ① أنهي Custom App الـ Worker واخد منه صلاحياته ② الإصدار المطلوب ↔ اللي شوبيفاي نفّذت بيه فعلًا.
// مستقلة بنداءها: مابتحتاجش تعديل في `shopifyGQL`، ومابترميش — الفشل سطر أحمر لوحده.
// (منسوخة كما هي من templates/worker-skeleton.js)
async function diagShopifyApp(env, token, apiVersion) {
  const A = 'تطبيق شوبيفاي (Custom App)', V = 'شوبيفاي API version';
  try {
    const resp = await fetch(`https://${env.SHOP_DOMAIN}/admin/api/${apiVersion}/graphql.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
      body: JSON.stringify({ query: '{ currentAppInstallation { app { title apiKey } } }' }),
    });
    const served = resp.headers.get('X-Shopify-API-Version');
    const version = {
      ok: served === apiVersion, label: V,
      detail: served
        ? `المطلوب ${apiVersion} · الفعلي ${served}` + (served === apiVersion ? '' : ' — الأداة شغّالة على إصدار غير المكتوب في الكود')
        : `المطلوب ${apiVersion} · شوبيفاي ما رجّعتش الهيدر X-Shopify-API-Version`,
    };
    const data = await resp.json().catch(() => null);
    const app = data?.data?.currentAppInstallation?.app;
    const why = data?.errors?.map?.(e => e.message).join(' | ') || `HTTP ${resp.status}`;
    return [
      { ok: !!app?.title, label: A, detail: app?.title ? `${app.title} · Client ID ${app.apiKey}` : `تعذّر — ${why}` },
      version,
    ];
  } catch (e) {
    return [{ ok: false, label: A, detail: e.message }, { ok: false, label: V, detail: `المطلوب ${apiVersion} · ${e.message}` }];
  }
}

// ══════════════════════════════════════════════════════════════
// §PACK
// ══════════════════════════════════════════════════════════════

// ─── §PACK::queries ───
// v2.0.0: الاتصالات كلها بقت مصفّحة (paginated). أي بقايا قصّ بترجع
// كـ truncated في الرد بدل ما تعدّي بصمت — الـ fingerprint نفسه بيتحسب
// على القايمة، فالقصّ الصامت كان معناه كشف تغيير غلط.
// ⚠️ fulfillableQuantity · ProductVariant.image · Product.featuredImage كلهم
// معلَّمين deprecated في schema شوبيفاي (2026-01 و2026-10) — لسه شغّالين، وfulfillableQuantity
// تحديدًا هو مصدر الحقيقة المعتمد للأداة (راجع CLAUDE.md). أي استبدال ليهم
// (remainingQuantity / media / featuredMedia) تغيير سلوك مش تنضيف — يتعمل لوحده.
const LI_FIELDS = `
  id
  title
  sku
  quantity
  currentQuantity
  fulfillableQuantity
  variant {
    id
    barcode
    image { url }
    product { featuredImage { url } }
    selectedOptions { name value }
  }
`;

const RETURN_FIELDS = `
  id
  status
  createdAt
  exchangeLineItems(first: 50) {
    pageInfo { hasNextPage }
    nodes {
      id
      quantity
      lineItems {
        id
        title
        sku
        quantity
        variant {
          id
          barcode
          image { url }
          product { featuredImage { url } }
          selectedOptions { name value }
        }
      }
    }
  }
`;

const ORDER_CORE_QUERY = `
query GetOrderForPack($id: ID!) {
  order(id: $id) {
    id
    legacyResourceId
    name
    note
    createdAt
    displayFulfillmentStatus
    displayFinancialStatus
    cancelledAt
    cancelReason
    edited

    # Stage detection metafields
    manual_status: metafield(namespace: "custom", key: "manual_status") { value }
    status_2_r_e:  metafield(namespace: "custom", key: "status_2_r_e")  { value }

    # Already-packed guards
    s1_packed_by: metafield(namespace: "custom", key: "s1_packed_by") { value }
    s2_packed_by: metafield(namespace: "custom", key: "s2_packed_by") { value }

    # §PROFILE (v2.6.0) — بيانات «ملف الأوردر» في نافذة التشخيص.
    # كلها حقول scalar على نفس الـ node — صفر connections جديدة، فالتكلفة
    # على حدود شوبيفاي شبه صفر (نفس منطق «عدد القطع» في أداة الطباعة).
    #
    # ⛔ حقل customer **مستبعَد عن قصد**: بيتطلّب صلاحية read_customers، وهي
    #    **مش** في صلاحيات الأداة (read_orders · write_orders · read_returns ·
    #    read_products). طلب حقل بره الصلاحيات بيرمي ACCESS_DENIED على
    #    **الاستعلام كله** — يعني get_order كان هيقع بالكامل عشان خانة اسم
    #    عميل مش لازمة أصلاً للسؤال اللي النافذة بتجاوب عليه.
    #
    # ⚠️ وممنوع أي علامة backtick في التعليق ده — الكتلة دي جوّه template
    #    literal، والعلامة بتقفله في نصّه. حصل فعلاً وقت كتابة النسخة دي.
    printing_time_s1: metafield(namespace: "custom", key: "printing_time_s1")     { value }
    printing_time_s2: metafield(namespace: "custom", key: "printing_time_s2")     { value }
    s1_packing_dt:    metafield(namespace: "custom", key: "s1_packing_date_time") { value }
    s2_packing_dt:    metafield(namespace: "custom", key: "s2_packing_date_time") { value }
    courier:          metafield(namespace: "custom", key: "courier")              { value }
    zone:             metafield(namespace: "custom", key: "zone")                 { value }

    wh_s1:            metafield(namespace: "custom", key: "package_whereabouts_s1") { value }
    wh_s2:            metafield(namespace: "custom", key: "package_whereabouts_s2") { value }

    lineItems(first: 100) {
      pageInfo { hasNextPage endCursor }
      nodes { ${LI_FIELDS} }
    }

    returns(first: 10) {
      pageInfo { hasNextPage endCursor }
      nodes { ${RETURN_FIELDS} }
    }
  }
}
`;

const LINE_ITEMS_PAGE_QUERY = `
query PackLineItemsPage($id: ID!, $after: String!) {
  order(id: $id) {
    lineItems(first: 100, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { ${LI_FIELDS} }
    }
  }
}
`;

const RETURNS_PAGE_QUERY = `
query PackReturnsPage($id: ID!, $after: String!) {
  order(id: $id) {
    returns(first: 10, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { ${RETURN_FIELDS} }
    }
  }
}
`;

// ─── §PACK::fetchOrderForPack ───
// بترجّع { order, truncated } — و`truncated` بتتحوّل لبانر في الواجهة.
// الحد الأقصى للصفحات موجود عشان أوردر شاذ ما يستهلكش الطلب كله.
const MAX_PAGES = 10;

async function fetchOrderForPack(env, token, gid) {
  const core  = await shopifyGQL(env, token, ORDER_CORE_QUERY, { id: gid }, 'getOrder');
  const order = core?.data?.order;
  if (!order) return { order: null, truncated: false };

  let truncated = false;

  // lineItems
  let liPage = order.lineItems?.pageInfo;
  let pages  = 0;
  while (liPage?.hasNextPage && pages < MAX_PAGES) {
    const next = await shopifyGQL(env, token, LINE_ITEMS_PAGE_QUERY,
      { id: gid, after: liPage.endCursor }, 'getOrderLineItemsPage');
    const conn = next?.data?.order?.lineItems;
    if (!conn) break;
    order.lineItems.nodes.push(...(conn.nodes || []));
    liPage = conn.pageInfo;
    pages++;
  }
  if (liPage?.hasNextPage) truncated = true;

  // returns
  let retPage = order.returns?.pageInfo;
  pages = 0;
  while (retPage?.hasNextPage && pages < MAX_PAGES) {
    const next = await shopifyGQL(env, token, RETURNS_PAGE_QUERY,
      { id: gid, after: retPage.endCursor }, 'getOrderReturnsPage');
    const conn = next?.data?.order?.returns;
    if (!conn) break;
    order.returns.nodes.push(...(conn.nodes || []));
    retPage = conn.pageInfo;
    pages++;
  }
  if (retPage?.hasNextPage) truncated = true;

  // exchangeLineItems متداخلة — مش قابلة للتصفيح من هنا، فالقصّ بيتبلّغ
  for (const ret of (order.returns?.nodes || [])) {
    if (ret.exchangeLineItems?.pageInfo?.hasNextPage) truncated = true;
  }

  return { order, truncated };
}

// ══════════════════════════════════════════════════════════════
// STAGE ANALYSIS
// ══════════════════════════════════════════════════════════════

// ⚠️ القيم منسوخة حرفيًا من `ecommoda-order-lifecycle` §S1/§S2 — الكابيتال
// محمول للمعنى، وأي حرف مختلف بيرجّع صفر مطابقات من غير أي error.
// v2.0.0: 'Printed' اتشالت — مش موجودة في أي من الـ choice lists.
const S1_VALUES = ['Confirmed', 'Confirmed + Edit', 'Ready'];
const S2_VALUES = ['Confirmed + RETURN', 'Confirmed + EXCHANGE', 'Ready'];
const ACTIVE_RETURN_STATUSES = ['OPEN', 'IN_PROGRESS', 'REQUESTED'];

// ─── §PACK::analyzeStage ───
function analyzeStage(order) {
  const manualVal = order.manual_status?.value || null;
  const s2reVal   = order.status_2_r_e?.value  || null;

  const activeReturns = (order.returns?.nodes || []).filter(r =>
    ACTIVE_RETURN_STATUSES.includes(r.status)
  );
  const hasActiveReturn = activeReturns.length > 0;
  const s1Signal        = !!(manualVal && S1_VALUES.includes(manualVal));
  const s2MetaSignal    = !!(s2reVal   && S2_VALUES.includes(s2reVal));
  const s2Signal        = s2MetaSignal || hasActiveReturn;

  const signals = {
    hasActiveReturn,
    activeReturnCount: activeReturns.length,
    manualStatus:      manualVal,
    status2re:         s2reVal,
    s1Signal,
    s2MetaSignal,
    s2Signal,
  };

  if (s2Signal && !s1Signal) {
    return { stage: 'S2', conflict: false, unclear: false, conflictType: null, signals };
  }

  if (s1Signal && !s2Signal) {
    return { stage: 'S1', conflict: false, unclear: false, conflictType: null, signals };
  }

  if (s1Signal && s2Signal) {
    let conflictType;
    if (hasActiveReturn && s2MetaSignal) {
      conflictType = 'يوجد return نشط و status_2_r_e محدد، ولكن manual_status لا يزال محدداً أيضاً — يرجى مسح manual_status';
    } else if (hasActiveReturn) {
      conflictType = 'يوجد return نشط (S2) ولكن manual_status لا يزال محدداً — يرجى مسح manual_status أو إضافة status_2_r_e';
    } else {
      conflictType = 'كلا الميتافيلدين محددان: manual_status=' + manualVal + ' وstatus_2_r_e=' + s2reVal + ' — يرجى مسح الميتافيلد غير الصحيح';
    }
    return { stage: 'S2', conflict: true, unclear: false, conflictType, signals };
  }

  return {
    stage:        'S1',
    conflict:     false,
    unclear:      true,
    conflictType: null,
    signals,
  };
}

// ─── §PACK::classifyOrderItems ───
// fulfillableQuantity هو مصدر الحقيقة الوحيد لتصنيف المنتجات (من v1.5.0).
// متضفش فلترة يدوية على الـ refunds تاني.
// v2.0.0: قطعة الاستبدال اللي ليها نظير في lineItems بتاخد كميتها من
// fulfillableQuantity — قبل كده الكمية كانت بتختلف حسب أنهي حلقة سبقت،
// فالـ fingerprint كان بيتغيّر من غير أي تغيير حقيقي في الأوردر.
function classifyOrderItems(order) {
  const lineItems = order.lineItems?.nodes || [];

  const fulfillableById = new Map();
  for (const li of lineItems) fulfillableById.set(li.id, li.fulfillableQuantity);

  const mapItem = (li, quantity) => ({
    id:       li.id,
    title:    li.title,
    sku:      li.sku || '',
    barcode:  li.variant?.barcode || '',
    quantity,
    image:    li.variant?.image?.url || li.variant?.product?.featuredImage?.url || null,
    options:  li.variant?.selectedOptions || [],
  });

  const activeItems = [];
  for (const li of lineItems) {
    if (li.fulfillableQuantity > 0) activeItems.push(mapItem(li, li.fulfillableQuantity));
  }

  const exchangeIds   = new Set();
  const exchangeItems = [];

  for (const ret of (order.returns?.nodes || [])) {
    for (const ex of (ret.exchangeLineItems?.nodes || [])) {
      for (const li of (ex.lineItems || [])) {
        if (exchangeIds.has(li.id)) continue;
        exchangeIds.add(li.id);
        const qty = fulfillableById.has(li.id) ? fulfillableById.get(li.id) : li.quantity;
        if (qty > 0) exchangeItems.push(mapItem(li, qty));
      }
    }
  }

  for (const li of lineItems) {
    if (li.fulfillableQuantity > 0 && !exchangeIds.has(li.id)) {
      exchangeIds.add(li.id);
      exchangeItems.push(mapItem(li, li.fulfillableQuantity));
    }
  }

  return { activeItems, exchangeItems };
}

// ─── §PACK::buildFingerprint ───
// ⚠️ الصيغة دي مرتبطة بـ itemSummary في complete_pack وبـ
// parseSavedItemsString تحت — الملفات الثلاثة بيتغيّروا مع بعض.
function buildFingerprint(items) {
  return JSON.stringify(
    (items || [])
      .map(i => `${(i.sku || i.title || '').trim().toLowerCase()}:${i.quantity || 0}`)
      .sort()
  );
}

// ─── §PACK::parseSavedItemsString ───
// fallback للصفوف القديمة بس. من v2.0.0 الـ fingerprint نفسه متخزّن في
// extra.fingerprint، فالتحليل النصي ماعادش المصدر الأساسي — وده مهم لأن
// أي منتج من غير SKU بيتخزّن بالـ title، وأي title فيه فاصلة بيكسر التقسيم.
function parseSavedItemsString(storedStr) {
  if (!storedStr) return null;
  try {
    const parts = storedStr.split(',').map(p => p.trim()).filter(Boolean);
    const items = [];
    for (const part of parts) {
      const match = part.match(/^(.+)\s×(\d+)$/);
      if (!match) return null;          // تقسيم مشكوك فيه → ماننتجش fingerprint كاذب
      items.push({ sku: match[1].trim(), quantity: parseInt(match[2], 10) });
    }
    return items.length ? items : null;
  } catch {
    return null;
  }
}

// ─── §PACK::readStoredFingerprint ───
// بترجّع { fingerprint, source } — أو fingerprint = null لو معرفناش،
// و"معرفناش" معناها changeDetected = true (الافتراضي الآمن).
function readStoredFingerprint(lastLog) {
  if (!lastLog) return { fingerprint: null, source: 'none' };

  if (lastLog.extra) {
    try {
      const extra = JSON.parse(lastLog.extra);
      if (extra && typeof extra.fingerprint === 'string' && extra.fingerprint) {
        return { fingerprint: extra.fingerprint, source: 'extra' };
      }
    } catch { /* extra مش JSON صالح — بنكمّل على الـ fallback */ }
  }

  const parsed = parseSavedItemsString(lastLog.items);
  if (parsed && parsed.length) {
    return { fingerprint: buildFingerprint(parsed), source: 'items_string' };
  }

  return { fingerprint: null, source: 'unreadable' };
}

// ─── §PACK::evaluatePackGuard ───
//
// حارس «اتغلّف قبل كده» — **مصدر واحد** لـ `get_order` و`complete_pack`.
//
// ⚠️ الدالة دي اتفصلت في v2.1.0 عشان الحارس ما يبقاش متكرّر في مكانين.
//    قبل كده الحارس كان في `get_order` **بس**، و`complete_pack` كان بيكتب
//    من غير أي قراءة — يعني الحارس كله كان **في العميل**، وتاب قديم أو
//    ضغطة مزدوجة بتعدّي عليه. أي تعديل في منطق الكشف مكانه هنا لوحده.
//    (مراجعة 03-09-2026 · R3 · order-lifecycle §1.5)
//
// بترجّع: { packedBy, changeDetected, storedItems, packingDateTime,
//           fingerprintSource, currentFingerprint, s2Cycle, newCycle,
//           previousCycle }
// و`packedBy = null` معناها الأوردر ما اتغلّفش في المرحلة دي أصلاً —
// **أو** (من v2.8.0) إن التغليف المسجّل بتاع **دورة S2 قديمة** (`newCycle`).
//
// 🔴 §S2-CYCLE (v2.8.0) — الحارس بقى بيعرف دورات الاستبدال.
//    `s2_packed_by` ميتافيلد على مستوى **الأوردر** مش الدورة، ومحدش بيفضّيه
//    لما دورة استبدال جديدة تتفتح. والبصمة `SKU:الكمية` بس — فدورة تانية
//    بنفس الصنف كانت بتطلع **نفس البصمة بالحرف** والحارس بيقول «اتغلّف
//    والبنود ما اتغيّرتش» ويحجب الطرد الجديد في `get_order` و`complete_pack`
//    مع بعض (`#55426` · 28-09-2026) — بينما الطابور بيعرضه «جاهز للتغليف».
//    الحكم دلوقتي بخطوتين، وأي واحدة فيهم كفاية تقول «دورة جديدة»:
//      ① `returnId` المسجّل في `extra` بتاع آخر صف S2 ≠ أحدث دورة حالية.
//      ② (للصفوف اللي قبل v2.8.0 — مفيهاش `returnId`) أحدث دورة **اتعملت
//         بعد** آخر تغليف S2. ده نفس منطق الطابور (`isPrintedNotPacked`:
//         «بعد آخر تغليف؟») — فالطابور والسكان بقوا متفقين.
//    ⚠️ لو الدورة أو التاريخ مش معروفين → السلوك القديم بالحرف (الاتجاه
//       الآمن هو الحجب، والتصعيد اليدوي موجود).
async function evaluatePackGuard(env, order, stage, items) {
  const packedByKey = stage === 'S1' ? 's1_packed_by' : 's2_packed_by';
  const packedBy    = order[packedByKey]?.value || null;
  const s2Cycle     = stage === 'S2' ? currentS2Cycle(order) : null;

  const currentFingerprint = buildFingerprint(items);
  if (!packedBy) {
    return { packedBy: null, changeDetected: false, storedItems: null,
             packingDateTime: null, fingerprintSource: 'none', currentFingerprint,
             s2Cycle, newCycle: false, previousCycle: null };
  }

  // ⚠️ آخر صف **لنفس المرحلة** — تغليف S1 مايتقارنش أبدًا بتغليف S2.
  //    الصف اللي مالوش `extra.stage` (أقدم من v2.0.0) بيفضل مقبول عشان
  //    السلوك القديم مايتكسرش على الأوردرات القديمة.
  const lastLog = await env.DB.prepare(
    `SELECT items, extra, timestamp FROM logs
     WHERE tool = ? AND type = 'packed' AND order_name = ?
       AND (json_extract(extra, '$.stage') = ? OR json_extract(extra, '$.stage') IS NULL)
     ORDER BY timestamp DESC LIMIT 1`
  ).bind(TOOL_NAME, order.name, stage).first();

  if (stage === 'S2' && isNewS2Cycle(order, s2Cycle, lastLog)) {
    return {
      packedBy: null, changeDetected: false, storedItems: null,
      packingDateTime: null, fingerprintSource: 'none', currentFingerprint,
      s2Cycle, newCycle: true,
      previousCycle: {
        packedBy,
        packingDateTime: order.s2_packing_dt?.value || lastLog?.timestamp || null,
        storedItems:     lastLog?.items || null,
      },
    };
  }

  const { fingerprint: storedFingerprint, source: fingerprintSource } = readStoredFingerprint(lastLog);

  // "معرفناش" = تغيير مكتشف (الافتراضي الآمن)
  const changeDetected = storedFingerprint === null
    ? true
    : currentFingerprint !== storedFingerprint;

  return {
    packedBy,
    changeDetected,
    storedItems:     lastLog?.items     || null,
    packingDateTime: lastLog?.timestamp || null,
    fingerprintSource,
    currentFingerprint,
    s2Cycle, newCycle: false, previousCycle: null,
  };
}

// ─── §S2-CYCLE::currentS2Cycle ───
// أحدث دورة إرجاع/استبدال — **نفس تعريف `classifyS2Subtype` بالحرف**
// (مش CANCELED/DECLINED · الأحدث بالـ `createdAt` مش بترتيب المصفوفة).
// تعريفين مختلفين للدورة = الطابور والسكان يفترقوا تاني (درس R1).
function currentS2Cycle(order) {
  const cycles = (order.returns?.nodes || [])
    .filter(r => !['CANCELED', 'DECLINED'].includes(r.status))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const cur = cycles[cycles.length - 1];
  return cur ? { returnId: cur.id, createdAt: cur.createdAt || null } : null;
}

// ─── §S2-CYCLE::isNewS2Cycle ───
function isNewS2Cycle(order, cycle, lastLog) {
  if (!cycle?.returnId) return false;

  // ① البصمة المسجّلة للدورة (v2.8.0+) — الأدق، ومالهاش علاقة بالساعات
  let storedReturnId = null;
  if (lastLog?.extra) {
    try { storedReturnId = JSON.parse(lastLog.extra)?.returnId || null; } catch { /* نكمّل */ }
  }
  if (storedReturnId) return storedReturnId !== cycle.returnId;

  // ② الصفوف القديمة: الدورة اتعملت بعد آخر تغليف S2؟
  //    ⚠️ لحظة زمنية مش نص — الميتافيلدات مكتوبة بـ `Z` و`+00:00`.
  const packedRaw = order.s2_packing_dt?.value || lastLog?.timestamp || null;
  const packedAt  = packedRaw ? Date.parse(packedRaw) : NaN;
  const createdAt = cycle.createdAt ? Date.parse(cycle.createdAt) : NaN;
  if (isNaN(packedAt) || isNaN(createdAt)) return false;
  return createdAt > packedAt;
}

// ══════════════════════════════════════════════════════════════
// §PROFILE + §ELIGIBILITY — «الأوردر ده مؤهل للتغليف؟» (v2.6.0)
//
// 🔴 **المشكلة اللي القسم ده اتكتب عشانها.** `analyzeStage` بتجاوب على سؤال
//    واحد بس: «S1 ولا S2؟» — **مش** «الأوردر ده مؤهل للتغليف؟». وقاعدة
//    الأهلية (`isPrintedNotPacked` + الحالة + S2=EXCHANGE) كانت عايشة في
//    `get_ready_orders` **لوحده**، يعني مسار السكان مالوش أي حارس أهلية.
//    النتيجة كانت **حفرة بوشّين**:
//      ① أوردر مالوش بنود → رسالة «لا توجد منتجات نشطة» **بلا أي سبب**،
//         والموظف مش عارف هو اتشحن ولا اتلغى ولا اترجّع.
//      ② أوردر **عنده بنود** بس مش مؤهل (`New Order` · `Pending Edit` ·
//         `Cancelled` في الميتافيلد · `Confirmed` بس ما اتطبعش) → **الشاشة
//         بتفتح عادي والموظف بيغلّف**. ودي كانت صامتة تمامًا.
//
// 🔴 **الحكم هنا في الـ Worker — مش في الواجهة.** قاعدة الطابور عايشة هنا
//    أصلاً، ونسخة تانية في `pack.html` = **درس R1 بالحرف** (نفس اللي حصل مع
//    بوابة بوسطة في هب v1.11.0: الرئيسية بتقول ٦٦ والصفحة بتفتح على ٦).
//    ⛔ ممنوع أي واجهة تحسب الأهلية عندها.
//
// 🔴 **والحكم على بيانات الأوردر الحيّة — مش على وجوده في جدول الطابور.**
//    الجدول **لقطة** عمرها لحد ١٥ دقيقة: أوردر اتضاف للطابور من دقيقتين كان
//    هيترفض رفض كاذب، وأوردر اتغلّف من جهاز تاني لسه في اللقطة.
//
// ⚠️ **التوافق مع الأداة المستقلة** (`Orders-Packing-Checker/index.html`):
//    الحقول **إضافة بس** — `ok` و`error` و`alreadyPacked` كلهم بيفضلوا
//    بالحرف. المستوى `warn` بيرجّع `ok: true` فالأداة القديمة بتفتح الشاشة
//    زي النهاردة بالظبط؛ والمستوى `blocked` بيرجّع `ok: false` فبتعرض توست
//    بالسبب — **تشديد مقصود**، لأن ده بالظبط الفشل ② فوق.
// ══════════════════════════════════════════════════════════════

// ─── §PROFILE::buildOrderProfile ───
// «ملف الأوردر» — كل اللي بيجاوب على «الأوردر ده حكايته إيه؟» في مكان واحد.
// بيترجّع في **كل** ردود `get_order` (نجاح وفشل)، لأن السؤال بيتسأل في
// الحالتين: نافذة التشخيص بتقراه، وزرار «📋 تفاصيل الأوردر» في شاشة
// التشييك بيقراه كمان.
//
// 🔴 **البنود بترجع بالكميات التلاتة كلها** — وده هو اللي بيجاوب «ليه مفيش
//    شغل هنا؟» بصريًا بدل ما نخمّن بجملة:
//      `2 → 2 → 0` = اتشحنت · `2 → 0 → 0` = اترجّعت أو اتلغت · `2 → 2 → 2` = لسه للشحن
//    التلاتة موجودة في `LI_FIELDS` **من قبل النسخة دي** — كانوا بيتحسبوا
//    ومابيتعرضوش.
// ⚠️ وبترجع **كل** البنود مش النشطة بس — `classifyOrderItems` بتفلتر على
//    `fulfillableQuantity > 0`، والبند المستبعَد هو بالظبط اللي بيفسّر الغياب.
function buildOrderProfile(order, stage, guard) {
  return {
    name:              order.name,
    orderId:           order.legacyResourceId || String(order.id).split('/').pop(),
    gid:               order.id,
    createdAt:         order.createdAt         || null,
    note:              order.note              || '',
    edited:            order.edited === true,
    stage,
    fulfillmentStatus: order.displayFulfillmentStatus || null,
    financialStatus:   order.displayFinancialStatus   || null,
    cancelledAt:       order.cancelledAt        || null,
    cancelReason:      order.cancelReason       || null,
    s1Status:          order.manual_status?.value     || null,
    s2Status:          order.status_2_r_e?.value      || null,
    printingTimeS1:    order.printing_time_s1?.value  || null,
    printingTimeS2:    order.printing_time_s2?.value  || null,
    packedByS1:        order.s1_packed_by?.value      || null,
    packedByS2:        order.s2_packed_by?.value      || null,
    packingDateS1:     order.s1_packing_dt?.value     || null,
    packingDateS2:     order.s2_packing_dt?.value     || null,
    // ⚠️ ده تاريخ **صف D1** مش الميتافيلد — الاتنين بيرجعوا عشان الاختلاف
    //    بينهم معلومة: ميتافيلد متملّي وصف D1 ناقص = الكتابة نجحت والتسجيل فشل.
    packingDateLog:    guard?.packingDateTime        || null,
    courier:           order.courier?.value          || null,
    zone:              order.zone?.value             || null,
    // v2.10.0 — عهدة الطرد الحالية (نافذة «اتغلّف قبل كده» بتعرضها). قراءة بحتة.
    whereaboutsS1:     order.wh_s1?.value            || null,
    whereaboutsS2:     order.wh_s2?.value            || null,
    lineItems: (order.lineItems?.nodes || []).map(i => ({
      title:               i.title || '',
      sku:                 i.sku   || '',
      quantity:            typeof i.quantity            === 'number' ? i.quantity            : null,
      currentQuantity:     typeof i.currentQuantity     === 'number' ? i.currentQuantity     : null,
      fulfillableQuantity: typeof i.fulfillableQuantity === 'number' ? i.fulfillableQuantity : null,
    })),
  };
}

// ─── §ELIGIBILITY::itemHints ───
// أسطر «ليه مفيش شغل هنا؟» — مبنية من البنود نفسها، مش من تخمين.
function itemHints(profile) {
  const hints = [];
  let shipped = 0, gone = 0, live = 0;
  for (const i of profile.lineItems) {
    const cur = i.currentQuantity, ful = i.fulfillableQuantity;
    if (ful > 0)                   live++;
    else if (cur === 0)            gone++;
    else if (cur > 0 && ful === 0) shipped++;
  }
  if (shipped) hints.push(`${shipped} بند الكمية المتبقية فيه صفر والكمية الحالية أكبر من صفر — يعني اتشحن بالفعل.`);
  if (gone)    hints.push(`${gone} بند الكمية الحالية فيه صفر — يعني اترجّع أو اتلغى من الأوردر.`);
  if (live)    hints.push(`${live} بند لسه فيه كمية للشحن — بس مش داخل في المرحلة دي.`);
  if (!profile.lineItems.length) hints.push('الأوردر مفيهوش أي بند أصلاً على شوبيفاي.');
  return hints;
}

// ─── §ELIGIBILITY::buildEligibility ───
//
// تلات مستويات — والفرق بينهم مش شدة اللون، هو مين بياخد القرار:
//   `blocked` → مفيش شغل ممكن يتعمل أصلاً · الشاشة مابتفتحش
//   `warn`    → فيه شغل بس فيه سبب يخلّي الموظف يراجع · بيكمّل بإقرار
//   `ok`      → عادي
//
// ⚠️ الترتيب مقصود: الحقيقة الأهم بتغلب. أوردر ملغي واتغلّف قبل كده
//    بيقول «ملغي» — لأن ده اللي بيغيّر تصرّف الموظف، مش «اتغلّف».
// ⚠️ و`already_packed` هنا وصف مش بوابة — نافذتَي «اتغلّف قبل كده»
//    الموجودتين من قبل النسخة دي هما اللي بيتعاملوا معاه، والواجهة بتديهم
//    الأسبقية. البند موجود هنا عشان الحكم يبقى مكتمل، مش عشان يتصرّف.
function buildEligibility(order, stage, stageAnalysis, items, guard, profile) {
  const s1  = order.manual_status?.value || null;
  const s2  = order.status_2_r_e?.value  || null;
  const own = stage === 'S2' ? s2 : s1;
  const printed = stage === 'S2'
    ? (order.printing_time_s2?.value || null)
    : (order.printing_time_s1?.value || null);

  const E = (level, code, title, reason, hints = []) =>
    ({ level, code, title, reason, hints });

  // ① تعارض في الميتافيلدين — لوحة التعارض الحمرا بتتعامل معاه في الواجهة
  if (stageAnalysis.conflict) {
    return E('blocked', 'conflict', 'تعارض في بيانات الأوردر',
      stageAnalysis.conflictType || 'الميتافيلدان محددان مع بعض — صحّح البيانات على شوبيفاي الأول.');
  }

  // ② ملغي على شوبيفاي — الدليل القاطع، مش تخمين من الكميات
  if (order.cancelledAt) {
    return E('blocked', 'cancelled_on_shopify', 'الأوردر ده ملغي على شوبيفاي',
      `الأوردر اتلغى على شوبيفاي${order.cancelReason ? ` (السبب المسجّل: ${order.cancelReason})` : ''} — مفيش أي حاجة تتغلّف فيه.`);
  }

  // ③ ملغي في ماكينة الحالات. ⚠️ `manual_status = Cancelled` بيقفل الأوردر
  //    كله — حتى لو المرحلة المحسوبة S2، لأن دورة الاستبدال بتاعة أوردر
  //    ملغي مالهاش معنى تشغيلي.
  if (s1 === 'Cancelled' || own === 'Cancelled') {
    return E('blocked', 'status_cancelled', 'حالة الأوردر «ملغي»',
      `حالة الأوردر ${s1 === 'Cancelled' ? 'الأساسي (S1)' : `(${stage})`} مسجّلة Cancelled — الأوردر ده مش المفروض يتغلّف. لو ده غلط، صحّح الحالة على شوبيفاي الأول.`);
  }

  // ④ اتغلّف قبل كده — وصف بس (شوف الملاحظة فوق)
  if (guard?.packedBy) {
    return E('blocked', 'already_packed', 'الأوردر اتغلّف قبل كده',
      `اتغلّف في المرحلة ${stage} بواسطة ${guard.packedBy}.`);
  }

  // ⑤ مفيش أي قطعة تتغلّف — ودي الحالة اللي كانت بتطلّع رسالة بلا سبب
  if (!items.length) {
    return E('blocked', 'no_items',
      stage === 'S2' ? 'مفيش أي قطعة استبدال تتغلّف' : 'مفيش أي قطعة تتغلّف في الأوردر ده',
      stage === 'S2'
        ? 'دورة الإرجاع/الاستبدال الحالية مفيهاش أي قطعة بديلة هتتشحن — يعني دي دورة استرجاع بس.'
        : 'كل بنود الأوردر كميتها المتبقية للشحن صفر.',
      itemHints(profile));
  }

  // ⑥ ما اتطبعش — نفس أول شرط في `isPrintedNotPacked` بتاع الطابور
  if (!printed || !String(printed).trim()) {
    return E('warn', 'not_printed', 'الأوردر ده ما اتطبعش',
      `مفيش وقت طباعة مسجّل على المرحلة ${stage} — يعني الأوردر ده مش في طابور التغليف، والطرد هيتقفل من غير الفاتورة جوّاه.`);
  }

  // ⑦ الحالة مش من حالات التغليف. ⚠️ `unclear` مش معناها «الحالة فاضية» —
  //    معناها «مش من القايمة»، وأوردر `Shipped` أو `New Order` حالته محددة
  //    تمامًا. الفرق ده هو اللي بانر الواجهة القديم كان بيقوله غلط.
  if (stageAnalysis.unclear) {
    return E('warn', 'status_not_packable', 'حالة الأوردر مش من حالات التغليف',
      own
        ? `حالة الأوردر دلوقتي ${own} — ودي مش من الحالات اللي بيتغلّف فيها (${(stage === 'S2' ? S2_VALUES : S1_VALUES).join(' · ')}).`
        : 'مفيش أي حالة مسجّلة على الأوردر (لا S1 ولا S2) — الأداة بتعامله كـ S1 افتراضيًا.');
  }

  // ⑧ دورة استرجاع فيها بنود — بتتغلّف فعلاً، بس الموظف لازم يعرف إنها
  //    مش دورة استبدال عادية
  if (stage === 'S2' && s2 === 'Confirmed + RETURN') {
    return E('warn', 'return_only', 'ده أوردر استرجاع',
      'حالة S2 مسجّلة «Confirmed + RETURN» — راجع البنود اللي تحت قبل ما تغلّف.');
  }

  return E('ok', 'ok', '', '');
}

// ══════════════════════════════════════════════════════════════
// §READY — طابور «جاهز للتغليف»
//
// مدموج من `ready-to-pack-worker` v2.1.0 (05-09-2026). الأداتين كانوا
// بيقروا **نفس** الميتافيلدات بنفس المنطق من ملفين منفصلين — وده اللي
// خلّى إصلاح R1 (`refundedIds`) يتعمل هنا في v1.5.0 ويفضل مكسور هناك
// لحد v2.1.0، والأداتين يقولوا حاجتين متضادتين عن نفس الأوردر.
//
// ⚠️ الفلترة **بتتعمل هنا مش في فلتر شوبيفاي.** فلتر شوبيفاي بيجيب
//    `manual_status:Ready` / `status_2_r_e:Ready` بس؛ شرط «اتطبع ولسه
//    ما اتغلّفش» بيتنفّذ في `isPrintedNotPacked` **بعد** الجلب. يعني
//    تعديل `READY_LIST_QUERY` لوحده مش كفاية.
// ══════════════════════════════════════════════════════════════

// ─── §READY::READY_LIST_QUERY — جلب الأوردرات بالفلتر (بدون بنود) ───
//
// بيجيب الميتافيلدات اللازمة للفلترة + displayFulfillmentStatus.
// البنود بتتجلب بـ READY_DETAIL_QUERY منفصل للـ S2 **بس**.
//
// ⚠️ displayFulfillmentStatus مش fulfillmentStatus — التانية بترجع فاضية
//    من غير أي error.
//
const READY_LIST_QUERY = `
  query GetReadyOrders($cursor: String, $queryStr: String) {
    orders(first: 250, after: $cursor, query: $queryStr) {
      pageInfo { hasNextPage endCursor }
      edges {
        node {
          id
          name
          legacyResourceId
          createdAt
          displayFulfillmentStatus
          manual_status:    metafield(namespace: "custom", key: "manual_status")        { value }
          status_2_r_e:     metafield(namespace: "custom", key: "status_2_r_e")         { value }
          printing_time_s1: metafield(namespace: "custom", key: "printing_time_s1")     { value }
          printing_time_s2: metafield(namespace: "custom", key: "printing_time_s2")     { value }
          s1_packed_by:     metafield(namespace: "custom", key: "s1_packed_by")         { value }
          s1_packing_dt:    metafield(namespace: "custom", key: "s1_packing_date_time") { value }
          s2_packed_by:     metafield(namespace: "custom", key: "s2_packed_by")         { value }
          s2_packing_dt:    metafield(namespace: "custom", key: "s2_packing_date_time") { value }
          courier:          metafield(namespace: "custom", key: "courier")              { value }
          zone:             metafield(namespace: "custom", key: "zone")                 { value }
        }
      }
    }
  }
`;

// ─── §READY::READY_DETAIL_QUERY — بنود تصنيف S2 (EXCHANGE vs RETURN_ONLY) ───
//
// بيجيب:
//   - lineItems: fulfillableQuantity — مصدر الحقيقة الوحيد للكمية النشطة
//   - returns:   exchangeLineItems لتحديد بنود الاستبدال الرسمية،
//                + createdAt و status لاختيار **أحدث دورة** (Rule 15 ②)
//
// ⚠️ `fulfillableQuantity` بيتجاب **جوّه** exchangeLineItems.lineItems كمان —
//    مش بس في lineItems الأعلى. كده الحكم على «بند استبدال لسه حيّ»
//    مابيعتمدش على lookup في map ممكن يفضى لو lineItems اتقصّت عند 50.
//    (اتأكد من schema 2026-01 على أوردر حي #52402 يوم 03-09-2026)
//
// ⚠️ مفيش بلوك `refunds` هنا **بقرار** — راجع R1 في `classifyS2Subtype`.
//    `fulfillableQuantity` بيعكس أي refund بالفعل، فجلب الـ refunds كان
//    بيغذّي استبعاد يدوي = خصم مزدوج.
//
const READY_DETAIL_QUERY = `
  query GetReadyOrderDetail($id: ID!) {
    order(id: $id) {
      id

      lineItems(first: 50) {
        pageInfo { hasNextPage }
        nodes {
          id
          fulfillableQuantity
        }
      }

      returns(first: 10) {
        pageInfo { hasNextPage }
        nodes {
          id
          status
          createdAt
          closedAt
          exchangeLineItems(first: 50) {
            pageInfo { hasNextPage }
            nodes {
              id
              lineItems {
                id
                fulfillableQuantity
              }
            }
          }
        }
      }
    }
  }
`;

// ─── §READY::fetchReadyOrders — pagination على READY_LIST_QUERY ───
async function fetchReadyOrders(env, token, queryStr, opName) {
  let cursor  = null;
  let hasNext = true;
  let pages   = 0;
  const all   = [];

  while (hasNext) {
    if (++pages > READY_MAX_PAGES) {
      throw new Error(
        `${opName}: تجاوز سقف الصفحات (${READY_MAX_PAGES} × 250 أوردر). ` +
        `ده مش الوضع الطبيعي للطابور — راجع الفلتر قبل ما ترفع السقف.`
      );
    }

    const data = await shopifyGQL(env, token, READY_LIST_QUERY, {
      cursor:   cursor,
      queryStr: queryStr,
    }, opName);

    // shopifyGQL بترمي على data الفاضية وعلى data.errors، فوصولنا هنا معناه
    // إن الرد سليم فعلاً. غياب `orders` هنا = تغيير في الـ schema، مش خطأ عابر.
    const conn = data.data.orders;
    if (!conn) throw new Error(`${opName}: الرد وصل بدون حقل orders — الفلتر: ${queryStr}`);

    for (const edge of conn.edges) all.push(edge.node);

    hasNext = conn.pageInfo.hasNextPage;
    cursor  = conn.pageInfo.endCursor;
  }

  return all;
}

// ─── §READY::classifyS2Subtype ───
//
// بيحدد نوع أوردر الـ S2 من بنوده الفعلية:
//   exchangeItems = البنود اللي هتتغلّف فعلاً في S2:
//     1. استبدال رسمي:   returns[].exchangeLineItems[].lineItems
//     2. استبدال غير رسمي: lineItems اللي fulfillableQuantity > 0 ومش في (1)
//
//   فيه بند هيتبعت → 'EXCHANGE' · مفيش → 'RETURN_ONLY' (استرجاع بس)
//
function classifyS2Subtype(orderDetail) {
  // ⚠️⚠️ ممنوع تُعاد إضافة `refundedIds` هنا مهما بدا منطقيًا — R1 في مراجعة
  //      03-09-2026، والقائمة الحمراء بند ١٠. `fulfillableQuantity` من شوبيفاي
  //      **بيعكس بالفعل** أي refund أو order edit، فأي استبعاد يدوي إضافي
  //      بيخصم الكمية مرتين ويشيل بند لسه فيه قطعة نشطة بعد مرتجع جزئي.
  //      الغلط ده اتعمل في `classifyOrderItems` هنا واتشال في v1.5.0،
  //      واتكرر في `ready_to_pack` واتشال في v2.1.0. **مرتين — متعملهاش تالتة.**

  // 1. أحدث دورة إرجاع/استبدال — مش تجميع على كل الدورات (Rule 15 ②)
  //
  //    الدورات القديمة بنودها اتسوّت خلاص. التجميع عليها كان بيخلّي دورة
  //    استبدال مقفولة من شهر تقول إن الأوردر فيه شغل دلوقتي.
  //
  //    ⚠️ الترتيب بالـ `createdAt` مش بترتيب المصفوفة — شوبيفاي مش ضامنة
  //       ترتيب `returns.nodes`، والاعتماد عليه بيدي «أحدث دورة» عشوائية.
  const cycles = (orderDetail.returns?.nodes || [])
    .filter(r => !['CANCELED', 'DECLINED'].includes(r.status))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const current = cycles[cycles.length - 1] || null;

  // 2. بنود الاستبدال الرسمية للدورة الحالية بس
  const formalExchange = [];
  for (const ex of (current?.exchangeLineItems?.nodes || [])) {
    for (const li of (ex.lineItems || [])) formalExchange.push(li);
  }
  const formalExchangeIds = new Set(formalExchange.map(li => li.id));

  // 3. بند استبدال رسمي **لسه فولفيلابل** = شغل حقيقي.
  //
  //    ⚠️ الشرط ده هو إصلاح R2(ب) في `ready_to_pack`. الكود القديم كان
  //    `if (formalExchangeIds.size > 0) return 'EXCHANGE'` — بيقصّر الدائرة
  //    قبل ما يتأكد إن البنود دي لسه فيها كمية. دورة استبدال بنودها اتشحنت
  //    خلاص (fulfillableQuantity = 0) كانت بترجّع EXCHANGE، الأوردر يظهر في
  //    الطابور، والمغلِّف يفتحه ويلاقي «لا توجد منتجات استبدال» = **شغل وهمي**.
  //    (اتأكد على بيانات حيّة: #30652 · #30816 · #31569 · #31739 · #31795
  //     كلهم exchangeLineItems بكمية صفر — 03-09-2026)
  if (formalExchange.some(li => (li.fulfillableQuantity || 0) > 0)) return 'EXCHANGE';

  // 4. استبدال غير رسمي: أي بند لسه فولفيلابل ومش من بنود الدورة الرسمية
  for (const li of (orderDetail.lineItems?.nodes || [])) {
    if ((li.fulfillableQuantity || 0) > 0 && !formalExchangeIds.has(li.id)) {
      return 'EXCHANGE';
    }
  }

  // 5. مفيش أي بند هيتغلّف → استرجاع بس
  return 'RETURN_ONLY';
}

// ─── §READY::readyDetailTruncated — القصّ في تفاصيل الأوردر ───
//
// التصنيف بيتحسب على القوايم اللي وصلت. لو القايمة اتقصّت، «مفيش بند
// فولفيلابل» ممكن تكون «البند الفولفيلابل كان في الصفحة اللي ما وصلتش».
// الفرق ده لازم يبان — نفس فلسفة `truncated` في §PACK.
function readyDetailTruncated(orderDetail) {
  if (orderDetail.lineItems?.pageInfo?.hasNextPage) return true;
  if (orderDetail.returns?.pageInfo?.hasNextPage)   return true;
  for (const ret of (orderDetail.returns?.nodes || [])) {
    if (ret.exchangeLineItems?.pageInfo?.hasNextPage) return true;
  }
  return false;
}

// ─── §READY::classifyS2Batch — تصنيف بتزامن محدود ───
//
// N+1 بطبيعته (نداء READY_DETAIL_QUERY لكل أوردر S2 مرشّح)، بس **بتزامن
// محدود** — Promise.all مفتوح على 30 أوردر بيولّد THROTTLED، واللي كان
// بيتحوّل لأوردرات مختفية من غير أي رسالة.
//
// بيرجّع { classified, failed } — الفشل **بيترجع**، مايتبلعش. الأوردر اللي
// فشل تصنيفه مش داخل النتيجة، والواجهة بتعرض بانر بالعدد.
// وكل عنصر في `classified` معاه `truncated` — تصنيف اتبنى على قايمة ناقصة.
//
async function classifyS2Batch(env, token, candidates) {
  const classified = [];
  const failed     = [];
  let   next       = 0;

  async function worker() {
    while (true) {
      const i = next++;
      if (i >= candidates.length) return;
      const node = candidates[i];
      try {
        const result = await shopifyGQL(
          env, token, READY_DETAIL_QUERY, { id: node.id }, `تفاصيل ${node.name}`
        );
        const detail = result.data.order;
        if (!detail) {
          failed.push({ orderName: node.name, reason: 'شوبيفاي رجّعت أوردر فاضي' });
          continue;
        }
        classified.push({
          node,
          subtype:   classifyS2Subtype(detail),
          truncated: readyDetailTruncated(detail),
        });
      } catch (e) {
        failed.push({ orderName: node.name, reason: e.message });
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(S2_CONCURRENCY, candidates.length) }, worker)
  );

  return { classified, failed };
}

// ─── §READY::isPrintedNotPacked — شرط «اتطبع ولسه ما اتغلّفش» ───
//
// السؤال الحقيقي مش «اتغلّف قبل كده؟» — هو **«اتطبع بعد آخر تغليف؟»**.
//
// ميتافيلدات التغليف **مبتتصفّرش بين دورات الإرجاع/الاستبدال**. أوردر خلّص
// دورة استبدال قبل كده بيفضل `s2_packed_by` متملّي فيه للأبد، فلما دورة
// جديدة تفتح وتتطبع كان الشرط القديم (`متملّي = اتغلّف`) بيفلتره برّه
// الطابور **للأبد** — والقطعة الجديدة مستنية تتغلّف ومحدش شايفها.
// طباعة أحدث من آخر تغليف = دورة جديدة اتفتحت واتطبعت وما اتغلّفتش.
// (R2-أ في `ready_to_pack` v2.1.0 — قرار أحمد المسار ب)
//
// ⚠️ التغيير **إضافي بحت**: النتيجة superset من السلوك القديم — كل أوردر
//    كان بيظهر لسه بيظهر، والزيادة هي حالة إعادة الطباعة بس. يعني مستحيل
//    يخفي شغل؛ أسوأ حالة ضوضاء، وحارس `evaluatePackGuard` هيقول «اتغلّف
//    قبل كده والبنود ما اتغيّرتش» لو ظهر بالغلط.
//
// ⚠️⚠️ المقارنة بـ `new Date()` **مش مقارنة نصوص**. `printing_time_s1/s2`
//      بتيجي **بصيغتين مختلفتين على نفس الحقل**:
//        · `2026-08-30T04:16:46Z`       ← من أداة الطباعة
//        · `2026-08-23T11:37:07+00:00`  ← من Bosta Bulk
//      (الاتنين مأكدين على أوردرات حيّة — #52641 و#51812 يوم 03-09-2026)
//      الصيغتين **بالصدفة** بيترتّبوا صح نصيًا في أغلب الحالات، بس ده هشّ:
//      `…T09:07:51.500Z` مقابل `…T09:07:51+00:00` بيدي ترتيب غلط، وأي
//      إزاحة غير `+00:00` بتكسره تمامًا. و`sX_packing_date_time` دايمًا
//      `…Z` من الأداة دي — فالمقارنة **عابرة للصيغ** بطبيعتها.
//
function isPrintedNotPacked(printed, packedBy, packedDt) {
  const isPrinted = !!(printed && printed.trim() !== '');
  if (!isPrinted) return false;

  const hasPackedBy = !!(packedBy && packedBy.trim() !== '');
  const hasPackedDt = !!(packedDt && packedDt.trim() !== '');

  // ما اتغلّفش خالص → محتاج تغليف.
  if (!hasPackedBy && !hasPackedDt) return true;

  // اتغلّف — يفضل السؤال: اتطبع **بعد** آخر تغليف؟
  const printedAt = new Date(printed);
  const packedAt  = hasPackedDt ? new Date(packedDt) : null;

  // تاريخ مش قابل للقراءة (أو تغليف بدون تاريخ — صفوف قديمة كتبت
  // `packed_by` بس) → بنرجع للسلوك القديم: «اتغلّف» = مايظهرش.
  // الاتجاه الآمن هنا هو **عدم** التكرار، لأن التصعيد اليدوي بالسكان موجود
  // في نفس الشاشة، والضوضاء في الطابور بتضيّع ثقة المخزن فيه.
  if (!packedAt || isNaN(printedAt.getTime()) || isNaN(packedAt.getTime())) return false;

  return printedAt.getTime() > packedAt.getTime();
}

// ─── §READY::shapeReadyOrder ───
//
// ⚠️ المفتاح الرقمي اسمه `orderId` والاسم `orderNumber` — القاعدة الموحّدة
//    في كل الستاك (worker-builder Step 5). الواجهة بتبني منهم لينك شوبيفاي.
//
function shapeReadyOrder(node, orderType, subtype = null) {
  const printingTime = orderType === 'S1'
    ? node.printing_time_s1?.value
    : node.printing_time_s2?.value;

  const orderId = node.legacyResourceId || node.id.split('/').pop();

  // order-lifecycle قاعدة 5: الـ fulfillment عمره ما بيتلغي لما الأوردر يرجع
  // لمحاولة توصيل تانية، فـ (S1 = Ready) + Fulfilled = **محاولة مكرّرة** مش
  // شحنة جديدة. لأوردرات S2 القيمة دي دايمًا Fulfilled من دورة S1 الأصلية،
  // فمالهاش معنى هناك وبترجع null.
  const isRepeatAttempt = orderType === 'S1'
    ? node.displayFulfillmentStatus === 'FULFILLED'
    : null;

  return {
    orderId:         orderId,
    orderNumber:     node.name,
    createdAt:       node.createdAt,
    orderType:       orderType,          // 'S1' | 'S2'
    s2Subtype:       subtype,            // 'EXCHANGE' | 'RETURN_ONLY' | null (S1)
    courier:         node.courier?.value || null,
    // custom.zone — choice list: Cairo+Giza · Other_Regions · Show_Room · BLANK.
    // بيترجّع **زي ما هو** والواجهة هي اللي بتترجمه؛ القيمة الغايبة و'BLANK'
    // الاتنين معناهم «مفيش منطقة مسجلة» بس الفرق بينهم بيتحدد في الواجهة.
    zone:            node.zone?.value || null,
    printingTime:    printingTime        || null,
    isRepeatAttempt: isRepeatAttempt,    // true | false | null (S2)
  };
}


// ══════════════════════════════════════════════════════════════
// §PICK — مانفست التجهيز (v2.11.0)
//
// الموظف بيفلتر طابور «جاهز للتغليف» وبيطبع ورقة واحدة فيها كل القطع
// المطلوبة لكل الأوردرات الظاهرة مجمّعة بالـ SKU، يروح المخزن يجيبها مرة
// واحدة وينقلها لطاولة التجهيز، وبعدين يغلّف بالطريقة المعتادة.
//
// 🔴 قراءة بحتة — مفيش أي ميوتيشن ولا كتابة في D1.
// 🔴 البنود من `classifyOrderItems` **نفسها** اللي `get_order`/`complete_pack`
//    بيستخدموها: S1 ← activeItems · S2 ← exchangeItems. مانفست بتقول حاجة
//    وشاشة التغليف بتطلب حاجة تانية = أسوأ من مفيش مانفست (درس R1).
// 🔴 الحكم على بيانات الأوردر **الحيّة** مش على لقطة الطابور (§ELIGIBILITY).
// ⚠️ مفيش backtick في تعليقات الاستعلام — الكتلة جوّه template literal.
// ══════════════════════════════════════════════════════════════

// بنفس حقول LI_FIELDS بس من غير الصور — المانفست مابتعرضش صور، وكل حقل
// في الـ 100 بند بيزوّد التكلفة المطلوبة على حد شوبيفاي.
const PICK_LI_FIELDS = `
  id
  title
  sku
  quantity
  currentQuantity
  fulfillableQuantity
  variant { id barcode selectedOptions { name value } }
`;

const PICK_RETURN_FIELDS = `
  id
  status
  createdAt
  exchangeLineItems(first: 50) {
    pageInfo { hasNextPage }
    nodes {
      id
      quantity
      lineItems {
        id
        title
        sku
        quantity
        variant { id barcode selectedOptions { name value } }
      }
    }
  }
`;

// returns بتتجاب للـ S2 بس (@include) — الـ S1 مالوش دورات استبدال تتغلّف.
const PICK_ORDER_QUERY = `
query PickOrder($id: ID!, $withReturns: Boolean!) {
  order(id: $id) {
    id
    legacyResourceId
    name
    displayFulfillmentStatus
    cancelledAt
    manual_status:    metafield(namespace: "custom", key: "manual_status")        { value }
    status_2_r_e:     metafield(namespace: "custom", key: "status_2_r_e")         { value }
    printing_time_s1: metafield(namespace: "custom", key: "printing_time_s1")     { value }
    printing_time_s2: metafield(namespace: "custom", key: "printing_time_s2")     { value }
    s1_packed_by:     metafield(namespace: "custom", key: "s1_packed_by")         { value }
    s1_packing_dt:    metafield(namespace: "custom", key: "s1_packing_date_time") { value }
    s2_packed_by:     metafield(namespace: "custom", key: "s2_packed_by")         { value }
    s2_packing_dt:    metafield(namespace: "custom", key: "s2_packing_date_time") { value }
    lineItems(first: 50) {
      pageInfo { hasNextPage endCursor }
      nodes { ${PICK_LI_FIELDS} }
    }
    returns(first: 10) @include(if: $withReturns) {
      pageInfo { hasNextPage }
      nodes { ${PICK_RETURN_FIELDS} }
    }
  }
}
`;

// بيرجّع واحد من: { skipped } · { failed } · { order }
async function fetchPickOrder(env, token, ref) {
  const label = `#${ref.id}`;
  let data;
  try {
    const res = await shopifyGQL(env, token, PICK_ORDER_QUERY,
      { id: `gid://shopify/Order/${ref.id}`, withReturns: ref.type === 'S2' }, `مانفست ${label}`);
    data = res.data.order;
  } catch (e) {
    return { failed: { orderId: ref.id, orderType: ref.type, reason: e.message } };
  }
  if (!data) return { failed: { orderId: ref.id, orderType: ref.type, reason: 'شوبيفاي مالقتش الأوردر' } };

  const orderNumber = data.name;
  const base = { orderId: ref.id, orderNumber, orderType: ref.type };

  // ── الحكم الحيّ — نفس شروط الطابور (get_ready_orders) ──────────
  const stageStatus = ref.type === 'S1' ? data.manual_status?.value : data.status_2_r_e?.value;
  const printed  = ref.type === 'S1' ? data.printing_time_s1?.value : data.printing_time_s2?.value;
  const packedBy = ref.type === 'S1' ? data.s1_packed_by?.value     : data.s2_packed_by?.value;
  const packedDt = ref.type === 'S1' ? data.s1_packing_dt?.value    : data.s2_packing_dt?.value;

  if (data.cancelledAt)
    return { skipped: { ...base, code: 'cancelled', reason: 'الأوردر اتلغى على شوبيفاي' } };
  if (stageStatus !== 'Ready')
    return { skipped: { ...base, code: 'status_changed',
      reason: `الحالة بقت ${stageStatus || 'فاضية'} — مبقاش جاهز للتغليف` } };
  if (!printed || !String(printed).trim())
    return { skipped: { ...base, code: 'not_printed', reason: 'لسه ما اتطبعش' } };
  if (!isPrintedNotPacked(printed, packedBy, packedDt))
    return { skipped: { ...base, code: 'already_packed', reason: 'اتغلّف خلاص' } };

  // ── بقية صفحات البنود (نادر — أكتر من ٥٠ بند) ────────────────────
  let truncated = false;
  let liPage = data.lineItems?.pageInfo;
  let pages = 0;
  while (liPage?.hasNextPage && pages < MAX_PAGES) {
    try {
      const next = await shopifyGQL(env, token, LINE_ITEMS_PAGE_QUERY,
        { id: `gid://shopify/Order/${ref.id}`, after: liPage.endCursor }, `مانفست بنود ${label}`);
      const conn = next?.data?.order?.lineItems;
      if (!conn) break;
      data.lineItems.nodes.push(...(conn.nodes || []));
      liPage = conn.pageInfo;
    } catch (e) {
      return { failed: { ...base, reason: e.message } };
    }
    pages++;
  }
  if (liPage?.hasNextPage) truncated = true;
  if (data.returns?.pageInfo?.hasNextPage) truncated = true;
  for (const ret of (data.returns?.nodes || [])) {
    if (ret.exchangeLineItems?.pageInfo?.hasNextPage) truncated = true;
  }

  const { activeItems, exchangeItems } = classifyOrderItems(data);
  const items = (ref.type === 'S1' ? activeItems : exchangeItems).map(i => ({
    sku:      i.sku || '',
    barcode:  i.barcode || '',
    title:    i.title || '',
    options:  i.options || [],
    quantity: i.quantity,
  }));

  if (!items.length)
    return { skipped: { ...base, code: 'no_items', reason: 'مفيش بنود نشطة تتغلّف' } };

  return { order: {
    ...base,
    isRepeatAttempt: ref.type === 'S1' ? data.displayFulfillmentStatus === 'FULFILLED' : null,
    truncated,
    items,
  } };
}

async function pickManifestBatch(env, token, refs) {
  const orders = [], skipped = [], failed = [];
  let next = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= refs.length) return;
      const r = await fetchPickOrder(env, token, refs[i]);
      if (r.order)   orders.push(r.order);
      if (r.skipped) skipped.push(r.skipped);
      if (r.failed)  failed.push(r.failed);
    }
  }
  await Promise.all(Array.from({ length: Math.min(PICK_CONCURRENCY, refs.length) }, worker));
  // ترتيب ثابت (الأوردرات بترجع بترتيب انتهاء الجلب مش ترتيب الطلب)
  const byNum = (a, b) => String(a.orderNumber || a.orderId).localeCompare(String(b.orderNumber || b.orderId), 'en', { numeric: true });
  orders.sort(byNum); skipped.sort(byNum);
  return { orders, skipped, failed };
}

// ══════════════════════════════════════════════════════════════
// §HANDLER
// ══════════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════════════
// §DONE-COUNTS — «اللي خلص النهارده / أمس» جاهز من الـ Worker (v2.9.0)
// ══════════════════════════════════════════════════════════════
// الهب (الشاشة الرئيسية · §HOME-DONE) كان بيعدّ ده في المتصفح بتصفيح get_logs.
// هنا العدّ في SQL واحد: أوردرات **مميزة** لكل يوم قاهرة.
// ⚠️ يوم القاهرة بـ Intl على Africa/Cairo (مش +3 ثابتة): مصر بترجع UTC+2 يوم 29-10-2026.
//    الحدود (بداية أمس / النهارده / بكرة) بتتحسب كلحظات UTC في JS، والـ SQL بيقارن
//    timestamp بيها مباشرةً — فمفيش أي إزاحة ثابتة جوّه الاستعلام.
//    ممنوع substr(timestamp,1,10) هنا: ده يوم UTC وبيفقد ٩م–١٢ص من يوم القاهرة.
// ⚠️ التمييز **جوّه اليوم الواحد**: نفس الأوردر أمس واليوم بيتعدّ في اليومين.
// ⚠️ read-only — صفر كتابة في D1.
const _cairoFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
function cairoOffsetMs(t) {
  const o = {};
  for (const p of _cairoFmt.formatToParts(new Date(t))) if (p.type !== 'literal') o[p.type] = p.value;
  const h = o.hour === '24' ? 0 : +o.hour;     // حارس: بعض المحركات بترجّع 24
  return Date.UTC(+o.year, +o.month - 1, +o.day, h, +o.minute, +o.second) - Math.floor(t / 1000) * 1000;
}
// بداية يوم القاهرة (`YYYY-MM-DD`) كلحظة UTC بالملّي.
function cairoDayStartMs(dayStr) {
  const guess = Date.parse(`${dayStr}T00:00:00Z`);
  return guess - cairoOffsetMs(guess - cairoOffsetMs(guess));
}
function cairoDays(now = Date.now()) {
  const addDay = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
  const today = new Date(now + cairoOffsetMs(now)).toISOString().slice(0, 10);
  return { today, yesterday: addDay(today, -1), tomorrow: addDay(today, 1) };
}

async function getDoneCounts(db, now = Date.now()) {
  const { today, yesterday, tomorrow } = cairoDays(now);
  const iso = d => new Date(cairoDayStartMs(d)).toISOString();
  const rows = await db.prepare(
    `SELECT CASE WHEN timestamp >= ? THEN 'today' ELSE 'yesterday' END AS bucket,
            COUNT(DISTINCT REPLACE(TRIM(order_name), '#', '')) AS n
       FROM logs
      WHERE tool = ? AND type = 'packed'
        AND order_name IS NOT NULL AND TRIM(order_name) <> ''
        AND timestamp >= ?
        AND timestamp < ?
      GROUP BY bucket`
  ).bind(iso(today), TOOL_NAME, iso(yesterday), iso(tomorrow)).all();
  const out = { today: 0, yesterday: 0 };
  for (const r of rows.results || []) if (r.bucket in out) out[r.bucket] = r.n;
  return { today, yesterday, counts: out };
}

export default {
  async fetch(request, env) {

    // OPTIONS preflight — always first
    if (request.method === 'OPTIONS')
      return new Response(null, { status: 204, headers: getCORS(request) });

    // ── R6: حارس WORKER_SECRET الغايب — **قبل** أي مقارنة ─────────
    // من غير السطور دي: لو السيكرت اتنسي أو النسخة اتنشرت بدون Promote،
    // يبقى env.WORKER_SECRET === undefined، والقالب بيتقيّم للنص الحرفي
    // "Bearer undefined" — فأي طلب بالرأس ده **بيعدّي المصادقة**.
    // (مراجعة 03-09-2026 · R6 · نفس حارس logistics-control-center-worker)
    // v2.13.0: `typeof` + `trim()` (worker-builder Step 8) — قيمة مسافات بس كانت بتعدّي `!env.WORKER_SECRET`.
    if (typeof env.WORKER_SECRET !== 'string' || !env.WORKER_SECRET.trim()) {
      return json({
        error: 'WORKER_SECRET غير مضبوط على الـ Worker — أضفه من Settings → Variables ثم اعمل Promote',
        step:  'env',
      }, 500, request);
    }

    // WORKER_SECRET check — always second
    // ⚠️ `json()` مش `new Response` — `getCORS` مابيرجّعش 'Content-Type'.
    const auth = request.headers.get('Authorization');
    if (!auth || auth !== `Bearer ${env.WORKER_SECRET}`)
      return json({ error: 'Unauthorized' }, 401, request);

    const url    = new URL(request.url);
    const action = url.searchParams.get('action') || '';

    try {

      // ─── §AUTH ────────────────────────────────────────────

      if (action === 'check_employee') {
        const username = url.searchParams.get('username');
        if (!username) return json({ ok: false, error: 'username مطلوب' }, 400, request);
        const result = await checkEmployee(env.DB, username);
        return json({ ok: true, ...result }, 200, request);
      }

      if (action === 'register_pin') {
        if (request.method !== 'POST') return json({ error: 'POST required' }, 405, request);
        const { username, pin } = await request.json().catch(() => ({}));
        if (!username || !pin) return json({ ok: false, error: 'username و pin مطلوبان' }, 400, request);
        await registerPin(env.DB, username, pin);
        return json({ ok: true }, 200, request);
      }

      if (action === 'verify_employee') {
        if (request.method !== 'POST') return json({ error: 'POST required' }, 405, request);
        const { username, pin, appId } = await request.json().catch(() => ({}));
        if (!username || !pin) return json({ ok: false, error: 'username و pin مطلوبان' }, 400, request);

        const displayName = await verifyEmployee(env.DB, username, pin);
        if (!displayName) return json({ ok: false, error: 'PIN خطأ أو المستخدم غير موجود' }, 401, request);

        // الدخول نفسه نجح فعلاً — فشل D1 بعد كده logged:false مش 500
        let logged = true;
        try {
          await writeLog(env.DB, {
            tool:     resolveAuthTool(appId),
            type:     'login',
            employee: username,
            notes:    `دخول: ${displayName}`,
          });
        } catch (e) {
          logged = false;
        }
        return json({ ok: true, displayName, logged }, 200, request);
      }

      if (action === 'log_logout') {
        const username = url.searchParams.get('username');
        const appId    = url.searchParams.get('appId');
        let logged = true;
        if (username) {
          try {
            await writeLog(env.DB, {
              tool:     resolveAuthTool(appId),
              type:     'logout',
              employee: username,
              notes:    `خروج: ${username.replace(/_/g, ' ')}`,
            });
          } catch (e) {
            logged = false;
          }
        }
        return json({ ok: true, logged }, 200, request);
      }

      if (action === 'get_employees') {
        const { results } = await env.DB.prepare(
          'SELECT username, display_name FROM employees WHERE is_active = 1 ORDER BY display_name'
        ).all();
        return json({ ok: true, employees: results }, 200, request);
      }

      // ─── §DIAG ────────────────────────────────────────────
      // فحص ذاتي بدون أي كتابة. ⚠️ ممنوع يرجّع قيمة أي سر — الأسماء
      // والأطوال بس (الطول بيكشف المسافة المخفية في القيمة).

      if (action === 'get_config') {
        return json({ ok: true, version: WORKER_VERSION, tool: TOOL_NAME }, 200, request);
      }

      if (action === 'diag') {
        const checks = [];
        const origin = request.headers.get('Origin') || '';

        // ① متغيّرات البيئة — الأسماء والأطوال فقط
        const envKeys = Object.keys(env)
          .filter(k => typeof env[k] === 'string')
          .sort()
          .map(k => ({ name: k, length: String(env[k]).length }));
        const required = ['SHOP_DOMAIN', 'CLIENT_ID', 'CLIENT_SECRET', 'WORKER_SECRET'];
        const missing  = required.filter(k => !env[k] || !String(env[k]).trim());
        checks.push({
          key:   'env',
          ok:    missing.length === 0,
          label: 'متغيّرات الـ Worker',
          detail: missing.length
            ? `ناقص: ${missing.join('، ')} — ضِفها من Settings → Variables ثم Promote`
            : envKeys.map(k => `${k.name} (${k.length})`).join(' · '),
        });

        // ①ب بصمة الـ WORKER_SECRET — الطول لوحده مابيثبتش إن الأدوات على نفس
        // القيمة. البصمة بتكشف عضو لسه على السر القديم أو Promote ما اتعملش.
        checks.push({
          key:    'secretFp',
          ok:     !!env.WORKER_SECRET,
          label:  'بصمة WORKER_SECRET (مجموعة warehouse_ops)',
          detail: env.WORKER_SECRET
            ? `${await secretFingerprint(env.WORKER_SECRET)} — لازم تطابق باقي أعضاء المجموعة`
            : 'غايب',
        });

        // ② الـ Origin
        checks.push({
          key:   'origin',
          ok:    !origin || ALLOWED_ORIGINS.includes(origin),
          label: 'الـ Origin',
          detail: origin
            ? (ALLOWED_ORIGINS.includes(origin) ? `${origin} — مسموح` : `${origin} — غير مسموح، بياخد ${ALLOWED_ORIGINS[0]}`)
            : 'بدون Origin (نداء مباشر)',
        });

        // ③ D1
        try {
          const row = await env.DB.prepare(
            'SELECT COUNT(*) AS n FROM employees WHERE is_active = 1'
          ).first();
          checks.push({ key: 'd1', ok: true, label: 'قاعدة D1 (binding: DB)', detail: `متصلة — ${row?.n ?? 0} موظف نشط` });
        } catch (e) {
          checks.push({ key: 'd1', ok: false, label: 'قاعدة D1 (binding: DB)', detail: e.message });
        }

        // ④ صلاحيات تطبيق شوبيفاي
        let diagToken = null;
        try {
          assertEnv(env, 'shopify');
          const token = diagToken = await getAccessToken(env);
          const data  = await shopifyGQL(env, token,
            `query DiagScopes { currentAppInstallation { accessScopes { handle } } }`,
            {}, 'diagScopes');
          const scopes = (data?.data?.currentAppInstallation?.accessScopes || []).map(s => s.handle);
          // الصلاحيات دي مستخرجة من التحقق الفعلي للاستعلامات على الـ schema.
          // `read_returns` بيخدم §PACK و§READY الاتنين — تصنيف S2 في الطابور
          // بيقرا `returns` زي ما التغليف بيقراها. (v2.2.0)
          const needed = ['read_orders', 'write_orders', 'read_returns', 'read_products'];
          const lack   = needed.filter(s => !scopes.includes(s));
          checks.push({
            key:   'shopify',
            ok:    lack.length === 0,
            label: 'صلاحيات تطبيق شوبيفاي',
            detail: lack.length ? `ناقص: ${lack.join('، ')} — الموجود: ${scopes.join('، ')}` : scopes.join('، '),
          });
        } catch (e) {
          checks.push({ key: 'shopify', ok: false, label: 'صلاحيات تطبيق شوبيفاي', detail: e.message });
        }

        // ④ب التطبيق والإصدار (worker-builder ⑨ · v2.13.0) — diagShopifyApp مابترميش.
        //    من غير توكن السطرين بيتعرضوا فشل بالسبب، مش بيختفوا.
        const appRows = diagToken
          ? await diagShopifyApp(env, diagToken, SHOPIFY_API_VERSION)
          : [{ ok: false, label: 'تطبيق شوبيفاي (Custom App)', detail: 'تعذّر — مفيش توكن (راجع سطر الصلاحيات)' },
             { ok: false, label: 'شوبيفاي API version', detail: `المطلوب ${SHOPIFY_API_VERSION} · تعذّر — مفيش توكن` }];
        checks.push({ key: 'shopifyApp', ...appRows[0] }, { key: 'shopifyApiVersion', ...appRows[1] });

        // ④ج تكلفة الاستعلام (⑮) — معلومة ℹ️ من غير `ok`، من آخر نداء shopifyGQL ناجح.
        checks.push({
          key:   'throttleStatus',
          label: 'throttleStatus (رصيد شوبيفاي المتبقي)',
          detail: _lastThrottle
            ? `${_lastThrottle.currentlyAvailable} من ${_lastThrottle.maximumAvailable} · restoreRate ${_lastThrottle.restoreRate}/ث`
            : 'مفيش قراءة — مفيش نداء شوبيفاي ناجح لسه',
        });
        checks.push({
          key:   'actualQueryCost',
          label: 'actualQueryCost (تكلفة آخر نداء)',
          detail: _lastQueryCost
            ? `${_lastQueryCost.op}: ${_lastQueryCost.actual ?? '—'} نقطة (المطلوب ${_lastQueryCost.requested ?? '—'})`
            : 'مفيش قراءة — مفيش نداء شوبيفاي ناجح لسه',
        });

        // ⑤ بوسطة — مدخل «ماسح باركود بوسطة» (v2.4.0)
        // ⚠️ **مفيش نداء فعلي لبوسطة هنا** — الفحص على وجود المفتاح بس.
        //    نداء `/deliveries/search` برقم وهمي بيستهلك من حدود بوسطة
        //    وبيدّي «مش موجود» اللي مابتفرّقش بين مفتاح غلط ورقم غلط.
        checks.push({
          key:   'bosta',
          ok:    !!(env.BOSTA_API_KEY && String(env.BOSTA_API_KEY).trim()),
          label: 'مفتاح بوسطة (سكانر التتبع)',
          detail: env.BOSTA_API_KEY && String(env.BOSTA_API_KEY).trim()
            ? `BOSTA_API_KEY موجود (${String(env.BOSTA_API_KEY).length})`
            : 'BOSTA_API_KEY ناقص — مدخل «ماسح باركود بوسطة» هيفشل. ضِفه من Settings → Variables (Secret) ثم Promote',
        });

        // سطور المعلومة (من غير `ok`) ماتدخلش في الحكم — worker-builder ⑨ «قاعدة ok».
        return json({ ok: checks.every(c => c.ok !== false), version: WORKER_VERSION, tool: TOOL_NAME, checks }, 200, request);
      }

      // ─── §PACK ────────────────────────────────────────────

      // ── get_order ─────────────────────────────────────────
      if (action === 'get_order') {
        assertEnv(env, 'shopify');

        let orderId = url.searchParams.get('id')       || null;
        let name    = url.searchParams.get('name')     || null;
        const tracking = url.searchParams.get('tracking') || null;

        // ── مدخل «ماسح باركود بوسطة» (v2.4.0) ──────────────────
        // رقم التتبع بيتحوّل لاسم أوردر **قبل** أي نداء لشوبيفاي، وبعدها
        // الطريق هو نفس طريق السكانر العادي بالحرف: نفس البحث بالاسم،
        // نفس `fetchOrderForPack`، نفس `analyzeStage`، ونفس
        // `evaluatePackGuard`. **مفيش مسار تغليف تاني** — لو المدخل ده
        // خدّ طريق خاص بيه، حارس «اتغلّف قبل كده» هيفترق عن الأصلي وده
        // بالظبط اللي أنتج R3.
        let bostaInfo = null;
        if (!orderId && !name && tracking) {
          assertEnv(env, 'bosta');
          try {
            bostaInfo = await resolveTrackingToOrderName(env, tracking);
          } catch (e) {
            // ⚠️ 404 هنا معناها «بوسطة ردّت ومالقتش» أو «الرد بلا رقم
            //    أوردر» — والفشل التقني بيرجع بنفس الرسالة الصريحة، مش
            //    بـ«غير موجود» الصامتة.
            return json({ ok: false, error: e.message, step: 'bosta' }, 404, request);
          }
          name = bostaInfo.orderName;
        }

        const token = await getAccessToken(env);

        if (!orderId && name) {
          const normalized = name.replace(/^#/, '');
          const searchRes  = await shopifyGQL(env, token,
            `query FindOrder($q: String!) {
               orders(first: 1, query: $q) {
                 nodes { id legacyResourceId name }
               }
             }`,
            { q: `name:#${normalized}` }, 'findOrder'
          );

          const found = searchRes?.data?.orders?.nodes?.[0];
          if (!found) return json({
            ok: false,
            error: bostaInfo
              // رقم التتبع اتقرا صح من بوسطة — اللي مش موجود هو الأوردر
              // على شوبيفاي. الرسالة لازم تقول ده صراحةً، وإلا الموظف
              // هيفتكر إن السكانر هو اللي غلط.
              ? `شحنة ${bostaInfo.trackingNumber} على بوسطة مربوطة بالأوردر #${normalized}، والأوردر ده غير موجود على شوبيفاي`
              : `الأوردر #${normalized} غير موجود`,
            step: bostaInfo ? 'shopify' : undefined,
          }, 404, request);
          orderId = found.legacyResourceId || found.id.replace('gid://shopify/Order/', '');
        }

        if (!orderId) return json({ ok: false, error: 'id أو name مطلوب' }, 400, request);

        const gid = `gid://shopify/Order/${orderId}`;
        const { order, truncated } = await fetchOrderForPack(env, token, gid);
        if (!order) return json({ ok: false, error: 'الأوردر غير موجود' }, 404, request);

        const numericId = order.legacyResourceId || String(orderId);

        // ── Stage analysis
        const stageAnalysis = analyzeStage(order);
        const { stage } = stageAnalysis;

        const orderPayload = {
          id:                numericId,
          orderId:           numericId,   // المفتاح الموحّد للهايبر لينك في الواجهة
          gid:               order.id,
          name:              order.name,
          note:              order.note || '',
          fulfillmentStatus: order.displayFulfillmentStatus,
          // مصدر الأوردر — موجود بس لما الدخول كان من سكانر بوسطة.
          // الواجهة بتعرضه فوق شاشة التشييك عشان الموظف يشوف رقم التتبع
          // اللي فتح الأوردر ده، ويقدر يقارنه بالملصق اللي في إيده.
          bosta:             bostaInfo,
        };

        // ── Already-packed guard — عن طريق §PACK::evaluatePackGuard.
        //    نفس الدالة اللي `complete_pack` بينادها، فمستحيل الاتنين
        //    يفترقوا في المنطق (R3).
        const { activeItems, exchangeItems } = classifyOrderItems(order);
        const items = stage === 'S1' ? activeItems : exchangeItems;

        const guard = await evaluatePackGuard(env, order, stage, items);
        const relevantPackedBy = guard.packedBy;
        // §S2-CYCLE — الواجهة بتقول «دورة استبدال جديدة» بدل ما تسكت، عشان
        // الموظف اللي فاكر إنه غلّف الأوردر ده يعرف ليه الشاشة فتحت.
        const newS2Cycle = guard.newCycle ? guard.previousCycle : null;

        // §PROFILE + §ELIGIBILITY (v2.6.0) — بيترجّعوا في **كل** رد، نجاح
        // وفشل. «الأوردر ده حكايته إيه؟» سؤال بيتسأل في الحالتين: نافذة
        // التشخيص بتقراهم، وزرار «📋 تفاصيل الأوردر» في شاشة التشييك كمان.
        const profile     = buildOrderProfile(order, stage, guard);
        const eligibility = buildEligibility(order, stage, stageAnalysis, items, guard, profile);

        if (relevantPackedBy) {
          const { changeDetected, storedItems, packingDateTime, fingerprintSource } = guard;

          if (!changeDetected) {
            return json({
              ok:             false,
              alreadyPacked:  true,
              changeDetected: false,
              truncated,
              stage,
              packedBy:       relevantPackedBy,
              storedItems,
              packingDateTime,
              fingerprintSource,
              order: orderPayload,
              profile,
              eligibility,
              error: `هذا الأوردر تم تغليفه مسبقاً (${stage}) بواسطة ${relevantPackedBy}`,
            }, 200, request);
          }

          return json({
            ok:             false,
            alreadyPacked:  true,
            changeDetected: true,
            truncated,
            stage,
            packedBy:       relevantPackedBy,
            storedItems,
            packingDateTime,
            fingerprintSource,
            stageAnalysis,
            order: orderPayload,
            profile,
            eligibility,
            items: items.length > 0 ? items : activeItems,
          }, 200, request);
        }

        // §ELIGIBILITY — الحجب. بيغطّي فرع «مفيش بنود» القديم **وبيزوّد عليه**
        // الحالات اللي كانت بتعدّي في صمت (ملغي على شوبيفاي · حالة Cancelled).
        //
        // ⚠️ `conflict` مستثنى عن قصد: بيعدّي `ok: true` عشان **لوحة التعارض
        //    الحمرا** في الواجهة — سلوك قايم من قبل النسخة دي، والحجب هنا كان
        //    هيستبدل لوحة كاملة بنافذة أقل تفصيلاً.
        //
        // ⚠️ والرسالة نص عادي بلا أي markdown — الأداة المستقلة
        //    (`Orders-Packing-Checker/index.html`) بتعرضها في **توست خام**،
        //    فأي `**` كانت هتبان للموظف زي ما هي.
        if (eligibility.level === 'blocked' && eligibility.code !== 'conflict') {
          return json({
            ok:    false,
            truncated,
            stage,
            stageAnalysis,
            order: orderPayload,
            profile,
            eligibility,
            error: `${eligibility.title} — ${eligibility.reason}`,
          }, 200, request);
        }

        return json({
          ok:        true,
          truncated,
          stageAnalysis,
          stage,
          order:     orderPayload,
          profile,
          eligibility,
          items,
          newS2Cycle,
        }, 200, request);
      }

      // ── complete_pack ──────────────────────────────────────
      if (action === 'complete_pack') {
        if (request.method !== 'POST') return json({ error: 'POST required' }, 405, request);
        assertEnv(env, 'shopify');

        const body = await request.json().catch(() => ({}));
        // ⚠️ `stage` **مابيتقراش من العميل** — بيتحسب سيرفر-سايد تحت (R3).
        //    أي `stage` جاي في الـ body بيتجاهل تمامًا.
        const { orderId, employee, packedBy, items: clientItems, editReason } = body;
        // §ELIGIBILITY::ack (v2.6.0) — إقرار الموظف إنه شاف تحذير الأهلية
        // وكمّل بإرادته. ⚠️ **مش إلزامي**: الأداة المستقلة مابتبعتوش أصلاً،
        // ورفض الطلب من غيره كان هيكسرها. الرفض للمستوى `blocked` بس.
        const eligibilityAck = body?.eligibilityAck === true;

        if (!orderId || !employee || !packedBy) {
          return json({ ok: false, error: 'بيانات ناقصة: orderId · employee · packedBy مطلوبة' }, 400, request);
        }

        const token = await getAccessToken(env);
        const gid   = `gid://shopify/Order/${orderId}`;

        // ══════════════════════════════════════════════════════════
        // R3 — الحقيقة من شوبيفاي، مش من العميل
        //
        // قبل v2.1.0 الـ endpoint ده كان بياخد `stage` و`items` من الطلب
        // وبيكتب على طول. حارس «اتغلّف قبل كده» كان في `get_order` **بس** —
        // يعني الحارس كله في العميل، و«التحقق في العميل بس مش تحقق»
        // (order-lifecycle §1.5). سيناريوهات الفشل اللي كانت مفتوحة:
        //
        //   ١ تاب مفتوح من ساعة → المغلِّف يضغط «تم» → بيدوس على
        //     s1_packed_by ويكتب صف D1 تاني من غير أي مقاومة
        //   ٢ ضغطة مزدوجة / شبكة بطيئة → صفّين `packed` لنفس الأوردر
        //   ٣ جهاز تاني (بند ٨ في قرارات أحمد) → موظفين يغلّفوا نفس
        //     الأوردر والاتنين ياخدوا «تم»
        //   ٤ `stage` مغلوط من العميل → يكتب s1_* على أوردر S2
        //
        // ⚠️ ١ و٢ **حصلوا فعلاً**: في D1 تلات أوردرات اتغلّفوا مرتين في نفس
        //    المرحلة خلال دقايق — #43277 (100ث) · #45227 S1→S1 (168ث) ·
        //    #47507 S1→S1 (434ث). ده مش خطر نظري.
        //
        // التكلفة: استعلام قراءة إضافي واحد لكل `complete_pack`.
        // ══════════════════════════════════════════════════════════

        // ① اقرا الأوردر من شوبيفاي
        const { order: freshOrder } = await fetchOrderForPack(env, token, gid);
        if (!freshOrder) return json({ ok: false, error: 'الأوردر غير موجود على شوبيفاي' }, 404, request);

        // ② الـ stage يُحسب سيرفر-سايد
        const stageAnalysis = analyzeStage(freshOrder);
        const { stage }     = stageAnalysis;
        const orderName     = freshOrder.name;

        // ③ بنود المرحلة من الأوردر نفسه — مش من العميل
        const { activeItems, exchangeItems } = classifyOrderItems(freshOrder);
        const serverItems = stage === 'S1' ? activeItems : exchangeItems;

        if (serverItems.length === 0) {
          return json({
            ok: false, status: 'error', stage, orderName,
            error: `لا توجد منتجات ${stage === 'S1' ? 'نشطة' : 'استبدال'} في هذا الأوردر — مفيش حاجة تتغلّف`,
          }, 409, request);
        }

        // ④ حارس «اتغلّف قبل كده» — نفس دالة `get_order` بالظبط
        const guard = await evaluatePackGuard(env, freshOrder, stage, serverItems);

        // ④-ب §ELIGIBILITY سيرفر-سايد (v2.6.0) — **نفس** دالة `get_order`.
        //
        // 🔴 حارس في الواجهة بس **مش حارس** (order-lifecycle §1.5) — ده نفس
        //    الدرس اللي أنتج R3 بالحرف. تاب مفتوح من ساعة والأوردر اتلغى في
        //    الوقت ده كان هيعدّي، لأن الواجهة حكمت على لقطة قديمة.
        //
        // ⚠️ `already_packed` مستثنى — فرعه الخاص تحت (409 + `conflict`)
        //    بيرجّع بيانات التغليف السابق اللي الواجهة بتبني بيها نافذتها،
        //    والحجب العام هنا كان هيدهسه برسالة أفقر.
        // ⚠️ و`conflict` مستثنى برضه — لوحة التعارض في الواجهة بتتعامل معاه،
        //    والسلوك ده قايم من قبل النسخة دي.
        const cpProfile     = buildOrderProfile(freshOrder, stage, guard);
        const cpEligibility = buildEligibility(freshOrder, stage, stageAnalysis, serverItems, guard, cpProfile);
        if (cpEligibility.level === 'blocked'
            && cpEligibility.code !== 'already_packed'
            && cpEligibility.code !== 'conflict') {
          return json({
            ok: false, status: 'error', blocked: true, stage, orderName,
            profile:     cpProfile,
            eligibility: cpEligibility,
            error: `${cpEligibility.title} — ${cpEligibility.reason}`,
          }, 409, request);
        }

        if (guard.packedBy) {
          if (!guard.changeDetected) {
            return json({
              ok: false, status: 'error', conflict: true, stage, orderName,
              packedBy:        guard.packedBy,
              packingDateTime: guard.packingDateTime,
              storedItems:     guard.storedItems,
              error: `الأوردر اتغلّف بالفعل (${stage}) بواسطة ${guard.packedBy} — والبنود ما اتغيّرتش`,
            }, 409, request);
          }
          if (!editReason) {
            return json({
              ok: false, status: 'error', conflict: true, requiresReason: true,
              stage, orderName,
              packedBy:        guard.packedBy,
              packingDateTime: guard.packingDateTime,
              storedItems:     guard.storedItems,
              error: 'الأوردر اتغلّف قبل كده والبنود اتغيّرت — سبب الإعادة مطلوب',
            }, 409, request);
          }
        }

        const packedByKey    = stage === 'S1' ? 's1_packed_by'         : 's2_packed_by';
        const packingDateKey = stage === 'S1' ? 's1_packing_date_time' : 's2_packing_date_time';
        const tag            = stage === 'S1' ? 'S1=Packed'            : 'S2=Packed';
        const nowISO         = new Date().toISOString();

        // الأكشنز بتتملي أول بأول — مش بترجع من الدالة في الآخر (Step 5A ⑤)
        const actions  = [];
        const warnings = [];

        // ⑤ الأوردر اتغيّر بين ما الموظف فتحه وما ضغط «تم»؟ العملية بتكمل
        //    (البنود اللي بتتسجّل هي بنود السيرفر)، بس التحذير لازم يبان —
        //    الموظف شيّك على قايمة مختلفة عن اللي اتسجّلت.
        // ⑥ المرحلة كانت ملتبسة؟ العملية بتكمل (الموظف شاف التنبيه في
        //    `get_order` واختار يكمّل)، بس السبب بيتسجّل مع الصف — من غير
        //    كده الصف بيبان كأن المرحلة كانت قاطعة.
        if (stageAnalysis.conflict) {
          warnings.push(`المرحلة اتحسبت ${stage} مع تعارض في الإشارات: ${stageAnalysis.conflictType}`);
        } else if (stageAnalysis.unclear) {
          warnings.push(`مفيش إشارة واضحة للمرحلة — اتكتبت ${stage} كافتراضي. راجع manual_status و status_2_r_e.`);
        }

        if (Array.isArray(clientItems) && clientItems.length) {
          if (buildFingerprint(clientItems) !== guard.currentFingerprint) {
            warnings.push(
              'الأوردر اتعدّل بين ما فتحته وما ضغطت «تم» — اللي اتسجّل هو بنود الأوردر ' +
              'الحالية على شوبيفاي، مش اللي كانت على الشاشة. راجع الأوردر قبل ما تقفله.'
            );
          }
        }

        // ── 1. Write metafields — التلات فحوصات ──
        const metaData = await shopifyGQL(env, token,
          `mutation SetPackMetafields($metafields: [MetafieldsSetInput!]!) {
             metafieldsSet(metafields: $metafields) {
               metafields { key value }
               userErrors  { field message }
             }
           }`,
          {
            metafields: [
              {
                ownerId:   gid,
                namespace: 'custom',
                key:       packedByKey,
                value:     packedBy,
                type:      'single_line_text_field',
              },
              {
                ownerId:   gid,
                namespace: 'custom',
                key:       packingDateKey,
                value:     nowISO,
                type:      'date_time',
              },
            ],
          }, 'metafieldsSet'
        );

        const metaResult = metaData?.data?.metafieldsSet;
        const metaErrors = metaResult?.userErrors || [];
        if (metaErrors.length) {
          return json({ ok: false, status: 'error', actions,
            error: `Metafields: ${metaErrors.map(e => e.message).join(' | ')}` }, 400, request);
        }
        const writtenKeys = (metaResult?.metafields || []).map(m => m.key);
        if (!writtenKeys.includes(packedByKey) || !writtenKeys.includes(packingDateKey)) {
          return json({ ok: false, status: 'error', actions,
            error: 'metafieldsSet: شوبيفاي ما أكدتش كتابة الميتافيلدين' }, 400, request);
        }
        actions.push(`كتابة ${packedByKey} و${packingDateKey}`);

        // ── 2. Add tag — التلات فحوصات ──
        const tagData = await shopifyGQL(env, token,
          `mutation AddTag($id: ID!, $tags: [String!]!) {
             tagsAdd(id: $id, tags: $tags) {
               node { id ... on Order { tags } }
               userErrors { field message }
             }
           }`,
          { id: gid, tags: [tag] }, 'tagsAdd'
        );

        const tagResult = tagData?.data?.tagsAdd;
        const tagErrors = tagResult?.userErrors || [];
        if (tagErrors.length) {
          return json({ ok: false, status: 'error', actions,
            error: `Tag: ${tagErrors.map(e => e.message).join(' | ')}` }, 400, request);
        }
        const finalTags = tagResult?.node?.tags || null;
        if (!Array.isArray(finalTags)) {
          warnings.push(`الـ tag ${tag} اتبعت لشوبيفاي بس ما رجعتش قائمة الـ tags للتأكيد`);
        } else if (!finalTags.includes(tag)) {
          warnings.push(`الـ tag ${tag} مش موجود في الأوردر بعد الكتابة — راجع الأوردر يدويًا`);
        } else {
          actions.push(`إضافة tag ${tag}`);
        }

        // ── 2b. Write package whereabouts metafield — best-effort ──
        // عهدة الطرد (order-lifecycle §17): التغليف = الطرد لسه في المخزن،
        // فـ `Warehouse` بتتكتب هنا بغض النظر عن القناة اللي هتشحن بيها
        // بعدين (بوسطة أو مندوب) — قرار أحمد 15-09-2026 وسّع نطاق الحقل ده
        // ليشمل قناة بوسطة كمان، بعد ما كان محصور في مناديب/شو روم بس.
        // ⚠️ فشلها بيتحوّل لتحذير مش حجب — دي مصدر تتبّع عهدة مش جزء من
        // حارس التكرار، ونداء منفصل عن metafieldsSet فوق عشان فشلها
        // مايوقّفش كتابة packedBy/packingDate الجوهريين.
        const whereaboutsKey   = stage === 'S1' ? 'package_whereabouts_s1' : 'package_whereabouts_s2';
        const whereabouts       = { key: whereaboutsKey, value: 'Warehouse', written: false, error: null };
        try {
          const waData = await shopifyGQL(env, token,
            `mutation SetPackWhereabouts($metafields: [MetafieldsSetInput!]!) {
               metafieldsSet(metafields: $metafields) {
                 metafields { key value }
                 userErrors  { field message }
               }
             }`,
            { metafields: [{
                ownerId: gid, namespace: 'custom', key: whereaboutsKey,
                value: whereabouts.value, type: 'single_line_text_field',
              }] },
            'metafieldsSet'
          );
          const waErrors = waData?.data?.metafieldsSet?.userErrors || [];
          if (waErrors.length) {
            whereabouts.error = waErrors.map(e => e.message).join(' | ');
            warnings.push(`عهدة الطرد (${whereaboutsKey}) ما اتكتبتش: ${whereabouts.error}`);
          } else {
            whereabouts.written = (waData?.data?.metafieldsSet?.metafields || [])
              .some(m => m.key === whereaboutsKey);
            if (whereabouts.written) {
              actions.push(`عهدة الطرد: ${whereaboutsKey} = ${whereabouts.value}`);
            } else {
              warnings.push(`عهدة الطرد (${whereaboutsKey}) ما اتأكدتش كتابتها`);
            }
          }
        } catch (e) {
          whereabouts.error = e.message;
          warnings.push(`عهدة الطرد (${whereaboutsKey}) فشلت: ${e.message}`);
        }

        // ── 3. Build items summary + fingerprint ──
        // ⚠️ itemSummary مرتبط بـ parseSavedItemsString في get_order.
        // الـ fingerprint اتخزّن مستقل في extra عشان الكشف ما يبقاش
        // معتمد على تحليل نصي هشّ.
        //
        // ⚠️ v2.1.0 (R3): المصدر بقى `serverItems` مش بنود العميل. البصمة
        //    المخزّنة لازم تعبّر عن حالة الأوردر **وقت الكتابة**، لأن
        //    `get_order` بيقارن بيها المرة الجاية. بنود عميل قديمة كانت
        //    هتخزّن بصمة قديمة → كشف تغيير كاذب في الفحص اللي بعده.
        const itemCount   = serverItems.reduce((s, i) => s + (i.quantity || 1), 0);
        const itemSummary = serverItems.map(i => `${i.sku || i.title} ×${i.quantity}`).join(', ');
        const fingerprint = guard.currentFingerprint;   // = buildFingerprint(serverItems)
        const editNote    = editReason ? ` (سبب الإعادة: ${editReason})` : '';
        const result      = warnings.length ? 'warning' : 'success';

        // ── 4. Write D1 log — الفشل بيبان، مش بيسقّط عملية تمّت فعلاً ──
        let logged = true, logError = null;
        try {
          await writeLog(env.DB, {
            tool:      TOOL_NAME,
            type:      'packed',
            employee,
            orderId,
            orderName,
            notes:     `${stage} — ${itemCount} قطعة — ${packedBy}${editNote}`,
            extra:     { stage, packedBy, packingDate: nowISO, itemCount,
                         items: itemSummary, fingerprint, editReason: editReason || null,
                         // R3: إعادة تغليف بعد تغيير في البنود — الحارس
                         // السيرفر-سايد سمح بيها لأن `editReason` موجود.
                         repack:      !!guard.packedBy,
                         previousPackedBy: guard.packedBy || null,
                         // §S2-CYCLE (v2.8.0) — الدورة اللي الطرد ده بتاعها.
                         // `evaluatePackGuard` بيقارن بيها المرة الجاية، فدورة
                         // تانية بنفس الصنف ماتتحجبش. `newCycle` = فيه تغليف
                         // S2 سابق بس بتاع دورة قديمة.
                         ...(stage === 'S2' ? {
                           returnId:  guard.s2Cycle?.returnId || null,
                           newCycle:  !!guard.newCycle,
                           ...(guard.newCycle ? { previousCyclePackedBy: guard.previousCycle?.packedBy || null } : {}),
                         } : {}),
                         // §ELIGIBILITY (v2.6.0) — الحكم وقت الكتابة، على
                         // **كل** صف مش صفوف التحذير بس. «غلّفت أوردر ما
                         // اتطبعش» معلومة تشغيلية تستاهل تتسجّل (نفس مبدأ
                         // `extra.guard` في أداة الطباعة)، و«الصف ده كان
                         // عادي» معلومة كمان — من غيرها مفيش خط أساس تقارن
                         // بيه. والإقرار بيتكتب **بس لما يوصل فعلاً**:
                         // إقرار ما اتسألش عنه ومكتوب في D1 = كذب في السجل.
                         eligibility: { level: cpEligibility.level, code: cpEligibility.code },
                         ...(eligibilityAck ? { eligibilityAck: true } : {}),
                         packageWhereabouts: whereabouts,
                         result, actions, warnings },
            timestamp: nowISO,
          });
        } catch (e) {
          logged   = false;
          logError = e.message;
          warnings.push('العملية تمت على شوبيفاي بس ما اتسجلتش في D1');
        }

        // ── 5. Update D1 columns — بيتحقق من عدد الصفوف المتأثرة ──
        // من غير الفحص ده الأعمدة الأربعة ممكن تفضل NULL من غير أي خطأ.
        let columnsWritten = logged ? null : false;
        if (logged) {
          try {
            const upd = await env.DB.prepare(
              `UPDATE logs
               SET stage = ?, item_count = ?, items = ?, edit_reason = ?
               WHERE tool = ? AND type = 'packed' AND order_name = ? AND timestamp = ?`
            ).bind(
              stage, itemCount, itemSummary, editReason || null,
              TOOL_NAME, orderName, nowISO
            ).run();

            columnsWritten = (upd?.meta?.changes ?? 0) > 0;
            if (!columnsWritten) {
              warnings.push('أعمدة السجل الإضافية (stage · item_count · items) ما اتكتبتش — العرض في تاب السجل هيبان ناقص');
            }
          } catch (e) {
            columnsWritten = false;
            warnings.push(`أعمدة السجل الإضافية ما اتكتبتش: ${e.message}`);
          }
        }

        const status = warnings.length ? 'warning' : 'success';

        return json({
          ok: true, status, actions, warnings,
          logged, logError, columnsWritten,
          // `stage` و`orderName` و`items` كلهم **محسوبين سيرفر-سايد** (R3) —
          // الواجهة بتعرضهم عشان الموظف يشوف اللي اتسجّل فعلاً.
          stage, orderName, tag, packedBy, packingDate: nowISO, itemCount,
          items: serverItems,
          repack: !!guard.packedBy,
          stageAnalysis,
          packageWhereabouts: whereabouts,
        }, 200, request);
      }

      // ─── §READY ───────────────────────────────────────────

      // ── get_ready_orders — طابور «جاهز للتغليف» ────────────
      // قراءة بحتة: مفيش أي ميوتيشن ولا كتابة على أي أوردر ولا في D1.
      if (action === 'get_ready_orders') {
        assertEnv(env, 'shopify');
        const token = await getAccessToken(env);

        // S1 و S2 بالتوازي — نداءين مستقلين تمامًا
        const [s1Raw, s2Raw] = await Promise.all([
          fetchReadyOrders(env, token, 'metafields.custom.manual_status:Ready', 'أوردرات S1'),
          fetchReadyOrders(env, token, 'metafields.custom.status_2_r_e:Ready',  'أوردرات S2'),
        ]);

        // ── فلترة S1 ──────────────────────────────────────────
        const s1Filtered = s1Raw
          .filter(node => isPrintedNotPacked(
            node.printing_time_s1?.value,
            node.s1_packed_by?.value,
            node.s1_packing_dt?.value,
          ))
          .map(node => shapeReadyOrder(node, 'S1'));

        // ── فلترة S2 (بدون subtype بعد) ───────────────────────
        const s2Candidates = s2Raw.filter(node => isPrintedNotPacked(
          node.printing_time_s2?.value,
          node.s2_packed_by?.value,
          node.s2_packing_dt?.value,
        ));

        // ── تصنيف S2: EXCHANGE vs RETURN_ONLY ─────────────────
        // الفشل بيترجع للواجهة، مايتبلعش. أوردر فشل تصنيفه مش معناه إنه
        // مش موجود — معناه إننا معرفناش نصنّفه، والفرق ده لازم يبان.
        const { classified, failed } = await classifyS2Batch(env, token, s2Candidates);

        const s2Filtered = classified
          .filter(entry => entry.subtype === 'EXCHANGE')
          .map(({ node, subtype }) => shapeReadyOrder(node, 'S2', subtype));

        // أوردرات اتصنّفت على قايمة بنود/دورات مقصوصة — التصنيف **ممكن**
        // يكون غلط في الاتجاهين، فالأسماء بترجع للواجهة كتحذير منفصل.
        const s2Truncated = classified
          .filter(entry => entry.truncated)
          .map(entry => entry.node.name);

        // ── دمج + ترتيب ───────────────────────────────────────
        const orders = [...s1Filtered, ...s2Filtered].sort((a, b) =>
          new Date(b.createdAt) - new Date(a.createdAt)
        );

        return json({
          ok:       true,
          total:    orders.length,
          orders:   orders,
          // partial = القايمة دي ناقصة أوردرات معرفناش نصنّفها. الواجهة
          // بتعرض بانر أحمر — «تعذّر الاستعلام» مش «مش موجود».
          partial:  failed.length > 0,
          s2Failed: failed,
          // «صنّفنا بس مش شايفين كل حاجة» — نبرة تانية غير s2Failed.
          s2Truncated,
        }, 200, request);
      }

      // ── get_pick_manifest — بنود مجموعة أوردرات لمانفست التجهيز ──────
      // قراءة بحتة (POST بس عشان القايمة طويلة على URL). §PICK فوق.
      if (action === 'get_pick_manifest') {
        if (request.method !== 'POST') return json({ error: 'POST required' }, 405, request);
        assertEnv(env, 'shopify');
        const body = await request.json().catch(() => ({}));
        const seen = new Set();
        const refs = [];
        for (const o of (Array.isArray(body.orders) ? body.orders : [])) {
          const id   = String(o?.id ?? '').replace(/\D/g, '');
          const type = o?.type === 'S2' ? 'S2' : (o?.type === 'S1' ? 'S1' : null);
          if (!id || !type) return json({ ok: false, error: 'كل عنصر في orders لازم يبقى { id رقمي, type: S1 أو S2 }' }, 400, request);
          const k = `${id}:${type}`;
          if (!seen.has(k)) { seen.add(k); refs.push({ id, type }); }
        }
        if (!refs.length) return json({ ok: false, error: 'orders فاضية' }, 400, request);
        if (refs.length > PICK_MAX_ORDERS)
          return json({ ok: false, error: `الحد الأقصى ${PICK_MAX_ORDERS} أوردر في النداء الواحد — قسّم على دفعات` }, 400, request);

        const token = await getAccessToken(env);
        const { orders, skipped, failed } = await pickManifestBatch(env, token, refs);
        return json({
          ok: true, requested: refs.length,
          orders, skipped, failed,
          truncated: orders.filter(o => o.truncated).map(o => o.orderNumber),
        }, 200, request);
      }

      // ─── §DONE-COUNTS ─────────────────────────────────────────
      if (action === 'get_done_counts') {
        const r = await getDoneCounts(env.DB);
        return json({ ok: true, version: WORKER_VERSION, ...r }, 200, request);
      }

      // ─── §LOG-ENDPOINTS ───────────────────────────────────

      if (action === 'get_logs') {
        const p       = logParamsFrom(url, TOOL_NAME);
        // 🔴 parseInt('abc') → NaN · Math.min(NaN,100) → NaN → بيوصل لـ D1 كـ bind
        //    ويرجّع خطأ غامض. نفس الافتراضي (100) ونفس الحد (100).
        const limitRaw  = parseInt(url.searchParams.get('limit')  || '100', 10);
        const offsetRaw = parseInt(url.searchParams.get('offset') || '0',   10);
        const limit   = Number.isFinite(limitRaw)  ? Math.min(Math.max(limitRaw, 1), 100) : 100;
        const offset  = Number.isFinite(offsetRaw) ? Math.max(offsetRaw, 0) : 0;
        const sortBy  = url.searchParams.get('sortBy');
        const sortDir = url.searchParams.get('sortDir');
        const entries = await getLogs(env.DB, { ...p, limit, offset, sortBy, sortDir });
        return json({ ok: true, entries }, 200, request);
      }

      if (action === 'get_logs_count') {
        const total = await getLogsCount(env.DB, logParamsFrom(url, TOOL_NAME));
        return json({ ok: true, total }, 200, request);
      }

      if (action === 'get_logs_export') {
        const p = logParamsFrom(url, TOOL_NAME);
        const [entries, total] = await Promise.all([
          getLogsExport(env.DB, p),
          getLogsCount(env.DB, p),
        ]);
        return json({ ok: true, entries, cap: LOG_EXPORT_MAX, total,
                      truncated: total > LOG_EXPORT_MAX }, 200, request);
      }

      return json({ error: `action غير معروف: ${action}` }, 400, request);

    } catch (err) {
      console.error(err);
      return json({ ok: false, status: 'error', error: err.message }, 500, request);
    }
  }
};
