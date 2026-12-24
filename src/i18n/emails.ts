import type { Locale } from "./config";

/**
 * What Mizan's emails say, in each language; lib/email-content.ts puts them
 * together. Apart from the account's other words, which are sent along with
 * every page: no page needs these. A link always gets a line of its own, so
 * that a text read from the right cannot break it.
 */
export interface EmailWords {
  /** {name} is their first name. */
  greeting: string;
  signOff: string;
  /** The link that confirms an address. {hours} it works for. */
  verify: { subject: string; why: string; once: string };
  /** The link that sets a new password. {minutes} it works for. */
  reset: { subject: string; why: string; once: string };
  /** A week before the zakat day, and on it. */
  reminder: {
    /** The subject: on the day or just after, the day before, and further ahead ({days} is "5 days"). */
    subject: { today: string; tomorrow: string; ahead: string };
    /** The first line; {date} is the day in both calendars. */
    ahead: string;
    today: string;
    past: string;
    what: string;
    open: string;
    stop: string;
  };
}

export const EMAILS: Record<Locale, EmailWords> = {
  en: {
    greeting: "Assalamu alaikum {name},",
    signOff: "You are receiving this because of your account on Mizan.",
    verify: {
      subject: "Confirm your email for Mizan",
      why: "Confirm this address to receive password-reset links and, if you turn them on, zakat day reminders:",
      once: "The link works once, for {hours} hours. If you did not ask for it, ignore this message.",
    },
    reset: {
      subject: "Reset your Mizan password",
      why: "Someone asked to reset the password for this Mizan account. If it was you, choose a new one here:",
      once: "The link works once, for {minutes} minutes, and signs out every other device. If it was not you, ignore this message: your password has not changed.",
    },
    reminder: {
      subject: {
        today: "Your zakat year is complete",
        tomorrow: "Your zakat year closes tomorrow",
        ahead: "Your zakat year closes in {days}",
      },
      ahead: "Your zakat day is {date}: your zakat year completes then.",
      today: "Your zakat day is today, {date}: your zakat year completes today.",
      past: "Your zakat day was {date}: your zakat year completed then.",
      what: "That is the day to check what you own and work out your zakat. Confirm the date with your local moon-sighting if you follow one.",
      open: "Open your year in Mizan:",
      stop: "To stop these reminders, turn them off in Settings.",
    },
  },
  ar: {
    greeting: "السلام عليكم {name}،",
    signOff: "تصلك هذه الرسالة لأن لك حسابًا في ميزان.",
    verify: {
      subject: "أكّد بريدك الإلكتروني في ميزان",
      why: "أكّد هذا العنوان لتصلك روابط إعادة تعيين كلمة المرور، وتذكيرات يوم زكاتك إن شغّلتها:",
      once: "يعمل الرابط مرة واحدة، لمدة {hours} ساعة. إن لم تطلبه فتجاهل هذه الرسالة.",
    },
    reset: {
      subject: "أعد تعيين كلمة مرورك في ميزان",
      why: "طلب أحدهم إعادة تعيين كلمة المرور لحساب ميزان هذا. إن كنت أنت، فاختر كلمة مرور جديدة هنا:",
      once: "يعمل الرابط مرة واحدة، لمدة {minutes} دقيقة، ويُخرجك من كل الأجهزة الأخرى. إن لم تكن أنت، فتجاهل هذه الرسالة: لم تتغيّر كلمة مرورك.",
    },
    reminder: {
      subject: {
        today: "اكتمل عام زكاتك",
        tomorrow: "يكتمل عام زكاتك غدًا",
        ahead: "يكتمل عام زكاتك بعد {days}",
      },
      ahead: "يوم زكاتك: {date}. فيه يكتمل عام زكاتك.",
      today: "يوم زكاتك اليوم، {date}. اليوم يكتمل عام زكاتك.",
      past: "كان يوم زكاتك {date}. فيه اكتمل عام زكاتك.",
      what: "في هذا اليوم تراجع ما تملكه وتحسب زكاتك. وإن كنت تتبع رؤية الهلال في بلدك فتأكّد من التاريخ بها.",
      open: "افتح عامك في ميزان:",
      stop: "لإيقاف هذه التذكيرات، أوقفها من الإعدادات.",
    },
  },
  ur: {
    greeting: "السلام علیکم {name}،",
    signOff: "یہ پیغام آپ کو میزان پر آپ کے کھاتے کی وجہ سے ملا ہے۔",
    verify: {
      subject: "میزان کے لیے اپنی ای میل کی تصدیق کریں",
      why: "اس پتے کی تصدیق کریں تاکہ پاس ورڈ دوبارہ بنانے کے لنک، اور اگر آپ چالو کریں تو زکوٰۃ کے دن کی یاد دہانیاں، آپ کو مل سکیں:",
      once: "یہ لنک ایک بار، {hours} گھنٹے تک کام کرتا ہے۔ اگر آپ نے اسے نہیں منگوایا تو اس پیغام کو نظر انداز کر دیں۔",
    },
    reset: {
      subject: "اپنا میزان کا پاس ورڈ دوبارہ بنائیں",
      why: "کسی نے میزان کے اس کھاتے کا پاس ورڈ دوبارہ بنانے کو کہا ہے۔ اگر یہ آپ ہیں تو نیا پاس ورڈ یہاں چنیں:",
      once: "یہ لنک ایک بار، {minutes} منٹ تک کام کرتا ہے، اور باقی ہر ڈیوائس سے سائن آؤٹ کر دیتا ہے۔ اگر یہ آپ نہیں ہیں تو اس پیغام کو نظر انداز کر دیں: آپ کا پاس ورڈ نہیں بدلا۔",
    },
    reminder: {
      subject: {
        today: "آپ کا زکوٰۃ کا سال مکمل ہو گیا",
        tomorrow: "آپ کا زکوٰۃ کا سال کل مکمل ہوگا",
        ahead: "آپ کا زکوٰۃ کا سال {days} میں مکمل ہوگا",
      },
      ahead: "آپ کی زکوٰۃ کا دن {date} ہے: اس دن آپ کا زکوٰۃ کا سال مکمل ہوگا۔",
      today: "آپ کی زکوٰۃ کا دن آج ہے، {date}: آج آپ کا زکوٰۃ کا سال مکمل ہو رہا ہے۔",
      past: "آپ کی زکوٰۃ کا دن {date} تھا: اس دن آپ کا زکوٰۃ کا سال مکمل ہوا۔",
      what: "یہی وہ دن ہے جب آپ دیکھتے ہیں کہ آپ کے پاس کیا کچھ ہے اور اپنی زکوٰۃ کا حساب لگاتے ہیں۔ اگر آپ اپنے ہاں کی رویتِ ہلال پر چلتے ہیں تو تاریخ اس سے ملا لیں۔",
      open: "میزان میں اپنا سال کھولیں:",
      stop: "یہ یاد دہانیاں روکنے کے لیے انہیں سیٹنگز میں بند کر دیں۔",
    },
  },
  bn: {
    greeting: "আসসালামু আলাইকুম {name},",
    signOff: "মিযানে আপনার অ্যাকাউন্ট আছে বলে এই বার্তাটি পাচ্ছেন।",
    verify: {
      subject: "মিযানের জন্য আপনার ইমেইল নিশ্চিত করুন",
      why: "পাসওয়ার্ড নতুন করার লিংক আর, চালু করলে, যাকাতের দিন মনে করিয়ে দেওয়ার বার্তা পেতে এই ঠিকানাটি নিশ্চিত করুন:",
      once: "লিংকটি একবারই, {hours} ঘণ্টার জন্য কাজ করে। আপনি এটি না চেয়ে থাকলে এই বার্তা উপেক্ষা করুন।",
    },
    reset: {
      subject: "আপনার মিযান পাসওয়ার্ড নতুন করুন",
      why: "কেউ এই মিযান অ্যাকাউন্টের পাসওয়ার্ড নতুন করতে চেয়েছেন। আপনি হলে এখানে নতুন পাসওয়ার্ড বেছে নিন:",
      once: "লিংকটি একবারই, {minutes} মিনিটের জন্য কাজ করে, আর অন্য সব ডিভাইস থেকে সাইন আউট করে দেয়। আপনি না হলে এই বার্তা উপেক্ষা করুন: আপনার পাসওয়ার্ড বদলায়নি।",
    },
    reminder: {
      subject: {
        today: "আপনার যাকাতের বছর পূর্ণ হয়েছে",
        tomorrow: "কাল আপনার যাকাতের বছর পূর্ণ হবে",
        ahead: "{days} পরে আপনার যাকাতের বছর পূর্ণ হবে",
      },
      ahead: "আপনার যাকাতের দিন {date}: সেদিন আপনার যাকাতের বছর পূর্ণ হবে।",
      today: "আপনার যাকাতের দিন আজ, {date}: আজ আপনার যাকাতের বছর পূর্ণ হচ্ছে।",
      past: "আপনার যাকাতের দিন ছিল {date}: সেদিন আপনার যাকাতের বছর পূর্ণ হয়েছে।",
      what: "এই দিনেই দেখতে হয় আপনার কী কী আছে, আর যাকাতের হিসাব করতে হয়। আপনার এলাকার চাঁদ দেখা মেনে চললে তারিখটি মিলিয়ে নিন।",
      open: "মিযানে আপনার বছরটি খুলুন:",
      stop: "এই বার্তাগুলো আর না চাইলে সেটিংসে বন্ধ করে দিন।",
    },
  },
  id: {
    greeting: "Assalamu’alaikum {name},",
    signOff: "Anda menerima pesan ini karena Anda punya akun di Mizan.",
    verify: {
      subject: "Konfirmasi email Anda untuk Mizan",
      why: "Konfirmasi alamat ini agar Anda bisa menerima tautan atur ulang kata sandi dan, jika Anda menyalakannya, pengingat hari zakat:",
      once: "Tautan berlaku sekali, selama {hours} jam. Jika Anda tidak memintanya, abaikan pesan ini.",
    },
    reset: {
      subject: "Atur ulang kata sandi Mizan Anda",
      why: "Seseorang meminta kata sandi akun Mizan ini diatur ulang. Jika itu Anda, pilih kata sandi baru di sini:",
      once: "Tautan berlaku sekali, selama {minutes} menit, dan mengeluarkan Anda dari semua perangkat lain. Jika itu bukan Anda, abaikan pesan ini: kata sandi Anda tidak berubah.",
    },
    reminder: {
      subject: {
        today: "Tahun zakat Anda sudah genap",
        tomorrow: "Tahun zakat Anda genap besok",
        ahead: "Tahun zakat Anda genap {days} lagi",
      },
      ahead: "Hari zakat Anda jatuh pada {date}: saat itu tahun zakat Anda genap.",
      today: "Hari zakat Anda hari ini, {date}: tahun zakat Anda genap hari ini.",
      past: "Hari zakat Anda sudah lewat: {date}. Tahun zakat Anda genap pada hari itu.",
      what: "Itulah hari untuk melihat harta Anda dan menghitung zakat Anda. Jika Anda mengikuti rukyat di tempat Anda, cocokkan tanggalnya.",
      open: "Buka tahun Anda di Mizan:",
      stop: "Untuk menghentikan pengingat ini, matikan di Pengaturan.",
    },
  },
  ms: {
    greeting: "Assalamualaikum {name},",
    signOff: "Anda menerima mesej ini kerana anda mempunyai akaun di Mizan.",
    verify: {
      subject: "Sahkan e-mel anda untuk Mizan",
      why: "Sahkan alamat ini supaya anda boleh menerima pautan menetapkan semula kata laluan dan, jika anda menghidupkannya, peringatan hari zakat:",
      once: "Pautan berfungsi sekali, selama {hours} jam. Jika anda tidak memintanya, abaikan mesej ini.",
    },
    reset: {
      subject: "Tetapkan semula kata laluan Mizan anda",
      why: "Seseorang meminta kata laluan akaun Mizan ini ditetapkan semula. Jika itu anda, pilih kata laluan baharu di sini:",
      once: "Pautan berfungsi sekali, selama {minutes} minit, dan melog keluar semua peranti lain. Jika itu bukan anda, abaikan mesej ini: kata laluan anda tidak berubah.",
    },
    reminder: {
      subject: {
        today: "Tahun zakat anda sudah genap",
        tomorrow: "Tahun zakat anda genap esok",
        ahead: "Tahun zakat anda genap {days} lagi",
      },
      ahead: "Hari zakat anda jatuh pada {date}: ketika itu tahun zakat anda genap.",
      today: "Hari zakat anda hari ini, {date}: tahun zakat anda genap hari ini.",
      past: "Hari zakat anda sudah berlalu: {date}. Tahun zakat anda genap pada hari itu.",
      what: "Itulah hari untuk melihat harta anda dan mengira zakat anda. Jika anda mengikut rukyah di tempat anda, semak tarikhnya.",
      open: "Buka tahun anda di Mizan:",
      stop: "Untuk menghentikan peringatan ini, matikannya di Tetapan.",
    },
  },
  tr: {
    greeting: "Selamün aleyküm {name},",
    signOff: "Bu iletiyi Mizan’da bir hesabınız olduğu için aldınız.",
    verify: {
      subject: "Mizan için e-postanızı onaylayın",
      why: "Şifre sıfırlama bağlantılarını ve açarsanız zekât günü hatırlatmalarını alabilmek için bu adresi onaylayın:",
      once: "Bağlantı bir kez, {hours} saat boyunca çalışır. Siz istemediyseniz bu iletiyi dikkate almayın.",
    },
    reset: {
      subject: "Mizan şifrenizi sıfırlayın",
      why: "Biri bu Mizan hesabının şifresini sıfırlamak istedi. Bu sizseniz yeni şifrenizi buradan seçin:",
      once: "Bağlantı bir kez, {minutes} dakika boyunca çalışır ve diğer tüm cihazlardaki oturumu kapatır. Bu siz değilseniz iletiyi dikkate almayın: şifreniz değişmedi.",
    },
    reminder: {
      subject: {
        today: "Zekât yılınız doldu",
        tomorrow: "Zekât yılınız yarın doluyor",
        ahead: "Zekât yılınız {days} sonra doluyor",
      },
      ahead: "Zekât gününüz {date}: zekât yılınız o gün doluyor.",
      today: "Zekât gününüz bugün, {date}: zekât yılınız bugün doluyor.",
      past: "Zekât gününüz {date} idi: zekât yılınız o gün doldu.",
      what: "Bu, sahip olduklarınıza bakıp zekâtınızı hesaplayacağınız gündür. Bulunduğunuz yerde hilalin görülmesine uyuyorsanız tarihi ona göre kontrol edin.",
      open: "Yılınızı Mizan’da açın:",
      stop: "Bu hatırlatmaları durdurmak için Ayarlar’dan kapatın.",
    },
  },
  fr: {
    greeting: "Assalamu alaykoum {name},",
    signOff: "Vous recevez ce message parce que vous avez un compte sur Mizan.",
    verify: {
      subject: "Confirmez votre e-mail pour Mizan",
      why: "Confirmez cette adresse pour recevoir les liens de réinitialisation du mot de passe et, si vous les activez, les rappels de votre jour de zakat :",
      once: "Le lien fonctionne une fois, pendant {hours} heures. Si vous ne l’avez pas demandé, ignorez ce message.",
    },
    reset: {
      subject: "Réinitialisez votre mot de passe Mizan",
      why: "Quelqu’un a demandé à réinitialiser le mot de passe de ce compte Mizan. Si c’est vous, choisissez-en un nouveau ici :",
      once: "Le lien fonctionne une fois, pendant {minutes} minutes, et déconnecte tous les autres appareils. Si ce n’est pas vous, ignorez ce message : votre mot de passe n’a pas changé.",
    },
    reminder: {
      subject: {
        today: "Votre année de zakat est terminée",
        tomorrow: "Votre année de zakat se termine demain",
        ahead: "Votre année de zakat se termine dans {days}",
      },
      ahead: "Votre jour de zakat est le {date} : votre année de zakat se termine ce jour-là.",
      today: "Votre jour de zakat est aujourd’hui, {date} : votre année de zakat se termine aujourd’hui.",
      past: "Votre jour de zakat était le {date} : votre année de zakat s’est terminée ce jour-là.",
      what: "C’est le jour pour faire le compte de ce que vous possédez et calculer votre zakat. Si vous suivez l’observation de la lune là où vous vivez, confirmez la date d’après elle.",
      open: "Ouvrez votre année dans Mizan :",
      stop: "Pour arrêter ces rappels, désactivez-les dans les Réglages.",
    },
  },
};
