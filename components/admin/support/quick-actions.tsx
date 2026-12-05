import Link from "next/link";
import {
  BadgeCheck,
  BookOpen,
  DatabaseBackup,
  Download,
  Globe,
  HardDrive,
  KeyRound,
  LockOpen,
  LogOut,
  MessageCircle,
  MessagesSquare,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
  UserX,
} from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/support/confirm-submit";
import {
  refreshSiteCacheAction,
  resolveAppErrorAction,
  signOutOthersAction,
  unlockAllLoginsAction,
} from "@/app/support-actions";

type Props = {
  ar: boolean;
  howQuick?: string;
  howPlaybooks?: string;
  locks: number;
  openErrors: number;
  waOk: boolean;
  diskPct: number | null;
  backupAgeH: number | null;
  resolveAllConfirm?: string;
};

/**
 * The first things support reaches for: one-press fixes, then a short
 * guide per common problem with its own buttons inside.
 */
export function SupportQuickActions({
  ar,
  howQuick,
  howPlaybooks,
  locks,
  openErrors,
  waOk,
  diskPct,
  backupAgeH,
  resolveAllConfirm,
}: Props) {
  const L = (a: string, e: string) => (ar ? a : e);
  const SERVER = "ssh root@72.62.155.198";
  const markAllMsg =
    resolveAllConfirm ??
    L("علم كل الأخطاء المفتوحة كمحلولة؟ إن تكررت ستُفتح من جديد.", "Mark every open error as fixed? They reopen if seen again.");
  return (
    <>
      <section className="qa" aria-labelledby="qa-h">
        <header className="rad-con__sec-head">
          <h2 id="qa-h">{L("إجراءات سريعة", "Quick actions")}</h2>
          {howQuick ? <p className="rad-con__how">{howQuick}</p> : null}
        </header>
        <div className="qa-grid">
          <form action={refreshSiteCacheAction}>
            <button type="submit" className="qa-btn">
              <RefreshCw width={20} height={20} strokeWidth={1.5} aria-hidden />
              <b>{L("تحديث صفحات الموقع", "Refresh the site")}</b>
              <small>{L("بعد تعديل لا يظهر", "after an edit that does not show")}</small>
            </button>
          </form>
          <form action={unlockAllLoginsAction}>
            <button type="submit" className="qa-btn" data-hot={locks > 0 || undefined}>
              <LockOpen width={20} height={20} strokeWidth={1.5} aria-hidden />
              <b>{L("فتح كل الدخول المقفل", "Unlock all sign-ins")}</b>
              <small>{locks ? L(`${locks} مقفل الآن`, `${locks} locked now`) : L("لا شيء مقفل", "nothing locked")}</small>
            </button>
          </form>
          <form action={resolveAppErrorAction}>
            <input type="hidden" name="all" value="1" />
            <ConfirmSubmit className="qa-btn" data-hot={openErrors > 0 || undefined} message={markAllMsg}>
              <BadgeCheck width={20} height={20} strokeWidth={1.5} aria-hidden />
              <b>{L("علم الأخطاء كمحلولة", "Mark errors fixed")}</b>
              <small>
                {openErrors
                  ? L(`${openErrors} مفتوح — تعود إن تكررت`, `${openErrors} open — reopen if seen again`)
                  : L("لا أخطاء مفتوحة", "no open errors")}
              </small>
            </ConfirmSubmit>
          </form>
          <form action={signOutOthersAction}>
            <ConfirmSubmit
              className="qa-btn qa-btn--warn"
              message={L(
                "إخراج كل الحسابات الأخرى من كل الأجهزة؟ سيطلب منهم الدخول من جديد.",
                "Sign every other account out on all devices? They will sign in again."
              )}
            >
              <LogOut width={20} height={20} strokeWidth={1.5} aria-hidden />
              <b>{L("إخراج كل الجلسات الأخرى", "Sign out everyone else")}</b>
              <small>{L("كلمة مرور مسرّبة أو جهاز مفقود", "a leaked password or lost device")}</small>
            </ConfirmSubmit>
          </form>
          <Link href="/admin/inbox" className="qa-btn" data-hot={!waOk || undefined} prefetch={false}>
            <MessageCircle width={20} height={20} strokeWidth={1.5} aria-hidden />
            <b>{L("حالة واتساب", "WhatsApp status")}</b>
            <small>{waOk ? L("متصل", "connected") : L("يحتاج نظرة", "needs a look")}</small>
          </Link>
          <a href="/api/admin/audit-export" download className="qa-btn">
            <Download width={20} height={20} strokeWidth={1.5} aria-hidden />
            <b>{L("تنزيل سجل التدقيق", "Download the audit log")}</b>
            <small>CSV</small>
          </a>
          <a href="/api/admin/errors-export" download className="qa-btn">
            <Download width={20} height={20} strokeWidth={1.5} aria-hidden />
            <b>{L("تنزيل سجل الأخطاء", "Download the error log")}</b>
            <small>CSV</small>
          </a>
          <Link href="/admin/channel" className="qa-btn" prefetch={false}>
            <MessagesSquare width={20} height={20} strokeWidth={1.5} aria-hidden />
            <b>{L("قناة الفريق", "Team channel")}</b>
            <small>{L("أبلغ العميل بما حدث", "tell the client what happened")}</small>
          </Link>
          <Link href="/admin/team" className="qa-btn" prefetch={false}>
            <KeyRound width={20} height={20} strokeWidth={1.5} aria-hidden />
            <b>{L("الحسابات والأدوار", "Accounts and roles")}</b>
            <small>{L("حساب جديد أو تغيير دور", "new account or a role change")}</small>
          </Link>
          <Link href="/admin/support-plan" className="qa-btn" prefetch={false}>
            <BadgeCheck width={20} height={20} strokeWidth={1.5} aria-hidden />
            <b>{L("خطة الدعم", "Support plan")}</b>
            <small>{L("إنشاء · تعديل · إيقاف · دفع", "create · edit · pause · pay")}</small>
          </Link>
        </div>
      </section>

      <section className="qa" aria-labelledby="pb-h">
        <header className="rad-con__sec-head">
          <h2 id="pb-h">
            <BookOpen width={18} height={18} strokeWidth={1.5} aria-hidden />
            {L("ماذا تفعل عند…", "What to do when…")}
          </h2>
          {howPlaybooks ? <p className="rad-con__how">{howPlaybooks}</p> : null}
        </header>
        <div className="pb">
          <details>
            <summary>
              <Globe width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("الموقع لا يفتح أو بطيء", "The site is down or slow")}
            </summary>
            <ol>
              <li>{L("انظر بطاقات الفحص أعلى الصفحة: أي بطاقة حمراء تدلّك على السبب.", "Look at the check cards above: a red one points at the cause.")}</li>
              <li>
                {L("قاعدة البيانات متوقفة؟ على الخادم:", "Database down? On the server:")}{" "}
                <code dir="ltr">docker restart rare-oud-prod-postgres-1</code>
              </li>
              <li>
                {L("الموقع نفسه لا يرد؟ على الخادم:", "The site itself not answering? On the server:")}{" "}
                <code dir="ltr">docker restart rare-oud-prod-web-1</code>
              </li>
              <li>
                {L("للدخول للخادم:", "To reach the server:")} <code dir="ltr">{SERVER}</code>
              </li>
            </ol>
          </details>
          <details>
            <summary>
              <LockOpen width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("أحدهم لا يستطيع الدخول", "Someone cannot sign in")}
            </summary>
            <ol>
              <li>
                {L(
                  "بعد 5 محاولات خاطئة يُقفل الدخول 15 دقيقة. افتحه من «فتح كل الدخول المقفل» أو من قائمة الدخول المقفل بالأسفل.",
                  "Five wrong tries lock sign-in for 15 minutes. Lift it with “Unlock all sign-ins” or the locked list below."
                )}
              </li>
              <li>
                {L("نسي كلمة المرور (حساب إدارة)؟ على الخادم:", "Forgot the password (admin account)? On the server:")}{" "}
                <code dir="ltr">docker exec rare-oud-prod-web-1 npx tsx scripts/admin-reset-password.ts EMAIL</code>
              </li>
              <li>
                {L("فقد تطبيق التحقق بخطوتين؟", "Lost the two-step app?")}{" "}
                <code dir="ltr">docker exec rare-oud-prod-web-1 npx tsx scripts/clear-admin-totp.ts EMAIL</code>
              </li>
              <li>
                {L("تاجر؟ من صفحة التجار: إعادة تعيين كلمة المرور.", "A trader? From the traders page: reset the password.")}{" "}
                <Link href="/admin/traders">{L("التجار", "Traders")}</Link>
              </li>
            </ol>
          </details>
          <details>
            <summary>
              <MessageCircle width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("واتساب منقطع أو لا يرسل", "WhatsApp disconnected or not sending")}
            </summary>
            <ol>
              <li>
                {L("افتح صندوق واتساب: حالة الاتصال أعلى القائمة.", "Open the WhatsApp inbox: the connection state is at the top.")}{" "}
                <Link href="/admin/inbox">{L("الصندوق", "Inbox")}</Link>
              </li>
              <li>
                {L("آخر نبضة قديمة؟ أعد تشغيل العامل على الخادم:", "Heartbeat old? Restart the worker on the server:")}{" "}
                <code dir="ltr">docker restart rare-oud-prod-worker-1</code>
              </li>
              <li>
                {L(
                  "يطلب ربطاً من جديد؟ اربط الرقم من نافذة الاتصال في الصندوق. لا تفعّل الاتصال/الإرسال الحقيقي دون موافقة كتابية منفصلة.",
                  "Asks to pair again? Link the number from the inbox connection sheet. Do not flip real connect/send without separate written approval."
                )}
              </li>
            </ol>
          </details>
          <details>
            <summary>
              <RefreshCw width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("صفحة تعرض معلومة قديمة", "A page shows old information")}
            </summary>
            <ol>
              <li>{L("اضغط «تحديث صفحات الموقع» أعلاه، ثم أعد فتح الصفحة.", "Press “Refresh the site” above, then reopen the page.")}</li>
              <li>
                {L(
                  "ما زالت قديمة؟ تأكد أن التعديل حُفظ ونُشر (القطعة «منشورة» لا «مسودة»).",
                  "Still old? Check the edit was saved and published (the piece “published”, not “draft”)."
                )}
              </li>
            </ol>
          </details>
          <details>
            <summary>
              <TriangleAlert width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("ظهر خطأ لعميل", "A customer saw an error")}
            </summary>
            <ol>
              <li>
                {L(
                  "كل خطأ يُسجَّل تلقائياً في قسم «الأخطاء» بالأسفل، مع الصفحة والوقت وعدد المرات.",
                  "Every error is logged by itself in “Errors” below, with page, time and count."
                )}{" "}
                <a href="#errors">{L("الأخطاء", "Errors")}</a>
              </li>
              <li>{L("انسخ «تقرير التشخيص» وأرسله للمطوّر مع وصف ما فعله العميل.", "Copy the diagnostic report and send it with what the customer did.")}</li>
              <li>
                {L(
                  "بعد الإصلاح: اكتب ملاحظة قصيرة ثم «تم الإصلاح». إن تكرر الخطأ يعود مفتوحاً وحده. يمكنك فتح مشكلة في القناة من بطاقة الخطأ.",
                  "After the fix: add a short note then “Mark fixed”. If it happens again it reopens by itself. You can open a channel issue from the error card."
                )}
              </li>
            </ol>
          </details>
          <details>
            <summary>
              <UserX width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("حساب مشبوه أو جهاز مفقود", "A suspicious account or a lost device")}
            </summary>
            <ol>
              <li>
                {L("أخرج الحساب من كل الأجهزة من قائمة الحسابات بالأسفل.", "Sign the account out everywhere from the accounts list below.")}{" "}
                <a href="#tools">{L("الحسابات", "Accounts")}</a>
              </li>
              <li>{L("شكّ أوسع؟ «إخراج كل الجلسات الأخرى» أعلاه.", "Wider doubt? “Sign out everyone else” above.")}</li>
              <li>{L("تاجر مشبوه؟ عطّل حسابه من صفحة التجار.", "A suspicious trader? Disable the account on the traders page.")}</li>
              <li>{L("راجع «سجل التدقيق» لمعرفة ما جرى.", "Read the audit log to see what happened.")}</li>
            </ol>
          </details>
          <details data-hot={diskPct != null && diskPct >= 80 ? "" : undefined}>
            <summary>
              <HardDrive width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("المساحة تمتلئ", "Storage is filling up")}
              {diskPct != null ? <em>{diskPct}%</em> : null}
            </summary>
            <ol>
              <li>
                {L("انظر قسم «التخزين»: أي مجلد أو جدول يكبر.", "See “Storage”: which folder or table grows.")}{" "}
                <a href="#storage">{L("التخزين", "Storage")}</a>
              </li>
              <li>
                {L(
                  "كل تحديث للموقع ينظّف بقاياه وحده. الخادم يستضيف خدمات أخرى، فلا تشغّل أوامر تنظيف عامة: نسّق مع المطوّر عبر قناة الفريق.",
                  "Each release cleans its own leftovers. The server hosts other services, so run no global clean-up: agree it with the developer in the team channel."
                )}
              </li>
            </ol>
          </details>
          <details data-hot={backupAgeH == null || backupAgeH > 30 ? "" : undefined}>
            <summary>
              <DatabaseBackup width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("النسخ الاحتياطي أو الاستعادة", "Backups or a restore")}
            </summary>
            <ol>
              <li>{L("تُؤخذ نسخة كل يوم تلقائياً، وأخرى قبل كل تحديث للموقع.", "A copy is taken every day, and another before each release.")}</li>
              <li>
                {L("مكانها على الخادم:", "Where they are on the server:")} <code dir="ltr">/var/lib/rareoud/backups</code>
              </li>
              <li>{L("الاستعادة قرار كبير: نسّق مع المطوّر أولاً عبر قناة الفريق.", "A restore is a big step: agree it with the developer first in the team channel.")}</li>
            </ol>
          </details>
          <details>
            <summary>
              <ShieldAlert width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("تنبيه أمني عام", "A general security worry")}
            </summary>
            <ol>
              <li>{L("فعّل التحقق بخطوتين لكل حساب (قسم الأمان يعرض من بدونه).", "Turn on two-step for every account (Security shows who lacks it).")}</li>
              <li>{L("نزّل سجل التدقيق واحتفظ به.", "Download the audit log and keep it.")}</li>
              <li>{L("أخرج كل الجلسات الأخرى، ثم غيّر كلمات المرور.", "Sign everyone else out, then change passwords.")}</li>
            </ol>
          </details>
          <details>
            <summary>
              <BadgeCheck width={18} height={18} strokeWidth={1.5} aria-hidden />
              {L("إنشاء أو تعديل أو إلغاء خطة الدعم", "Create, edit or cancel the support plan")}
            </summary>
            <ol>
              <li>
                {L("افتح صفحة خطة الدعم.", "Open the support plan page.")}{" "}
                <Link href="/admin/support-plan">{L("خطة الدعم", "Support plan")}</Link>
              </li>
              <li>{L("إنشاء/تعديل من نموذج الإدارة أسفل الصفحة. الإيقاف يوقف الفوترة دون حذف السجل. الحذف يلغي الخطة بالكامل.", "Create/edit from the manage form at the bottom. Pause stops billing without wiping history. Delete cancels the plan entirely.")}</li>
              <li>{L("سجّل الدفع نقداً/تحويلاً/حوالة مع إيصال يظهر للعميل فوراً.", "Record cash/bank/remittance payment; the client sees a receipt at once.")}</li>
            </ol>
          </details>
        </div>
      </section>
    </>
  );
}
