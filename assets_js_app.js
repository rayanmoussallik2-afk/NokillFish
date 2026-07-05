(function ($) {
  // ================================================================
  //  API LAYER — connected to MySQL via api.php
  // ================================================================
  const API_URL = "api.php";
  const LANGUAGE_KEY = "noKillLanguage";
  let _d = {
    species: [], articles: [], media: [], events: [],
    members: [], registrations: [], newsletters: [], contacts: [],
    currentMember: null
  };
  let _adminAuth = false;

  async function api(action, method, body, isFormData) {
    method = method || "GET";
    const opts = { method: method, headers: {} };
    if (body && !isFormData) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    } else if (body && isFormData) {
      opts.body = body;
    }
    try {
      const res = await fetch(API_URL + "?action=" + action, opts);
      return await res.json();
    } catch (e) {
      return { success: false, message: "Erreur reseau." };
    }
  }

  async function loadAllData() {
    const [arts, med, evts, stats] = await Promise.all([
      api("get_articles"), api("get_media"), api("get_events"), api("get_stats")
    ]);
    if (arts.success) _d.articles = (arts.data || []).map(function(a) {
      return {
        id: a.id, title: a.titre, author: a.auteur, authorEmail: a.auteur_email,
        content: a.contenu, approved: a.approved,
        comments: (a.comments || []).map(function(c) {
          return { id: c.id, text: c.text, author: c.author, authorEmail: c.authorEmail, date: c.date };
        })
      };
    });
    if (med.success) _d.media = (med.data || []).map(function(m) {
      return { id: m.id, title: m.titre, author: m.auteur, type: m.type, zone: m.zone, approved: m.approved, url: m.url_media };
    });
    if (evts.success) _d.events = (evts.data || []).map(function(e) {
      return { id: e.id, title: e.titre, date: e.date, place: e.place, seats: e.seats };
    });
    // load species from static JSON
    try {
      const st = await api("get_static&key=especes");
      if (st.success && st.data) {
        _d.species = st.data.map(function(s) {
          return { id: s.id, name: s.nom, zone: s.zone, description: s.description, difficulty: s.difficulte };
        });
      }
    } catch(e2) { _d.species = []; }
    // load current member session
    const cm = await api("get_current_member");
    if (cm.success && cm.data) {
      _d.currentMember = { id: cm.data.id, name: cm.data.nom, email: cm.data.email, joinedAt: cm.data.joinedAt };
    }
    _d.stats = stats.success ? stats.data : { membres:0, articles:0, media:0, evenements:0 };
  }

  async function loadAdminData() {
    const [members, regs, nls, contacts] = await Promise.all([
      api("get_members"), api("get_registrations"), api("get_newsletters"), api("get_contacts")
    ]);
    if (members.success) _d.members = (members.data || []).map(function(m) {
      return { id: m.id, name: m.nom, email: m.email, joinedAt: m.date_inscription };
    });
    if (regs.success) _d.registrations = (regs.data || []).map(function(r) {
      return { id: r.id, name: r.nom, email: r.email, eventId: r.id_event, eventTitle: r.event_title };
    });
    if (nls.success) _d.newsletters = nls.data || [];
    if (contacts.success) _d.contacts = (contacts.data || []).map(function(c) {
      return { id: c.id, name: c.nom, email: c.email, message: c.message, is_read: c.is_read, sentAt: c.sent_at };
    });
  }

  // ================================================================
  //  UTILITIES
  // ================================================================
  function escapeHtml(v) {
    return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
  }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function setFieldState($f, msg) {
    var $fb = $f.siblings(".invalid-feedback");
    if (msg) { $f.addClass("is-invalid"); $fb.text(msg); }
    else { $f.removeClass("is-invalid"); $fb.text(""); }
  }
  function setFeedback(sel, msg, type) {
    $(sel).removeClass("feedback-success feedback-error")
      .addClass(type === "error" ? "feedback-error" : "feedback-success").text(msg);
  }

  // ================================================================
  //  TRANSLATIONS (FR / AR)
  // ================================================================
  const translations = {
    fr: {
      nav: ["Accueil", "A propos", "Especes & zones", "Blog", "Galerie", "Espace membre", "Evenements", "Contact / FAQ", "Admin"],
      footer1: "Communaute No Kill - Peche responsable - Protection de la biodiversite.",
      footer2: "Articles - Especes & zones - Galerie - Evenements - Communaute No Kill",
      title: "No Kill Eau Douce | Accueil",
      home: {
        badge: "Peche responsable, partage communautaire, nature preservee",
        title: 'La plateforme communautaire de la peche ecologique <span>No Kill</span>',
        text: "Decouvrez une experience immersive autour de la peche ecologique No Kill : articles, evenements, galerie media et communaute engagee pour preserver la biodiversite aquatique.",
        join: "Rejoindre la communaute",
        eventsCta: "Voir les evenements",
        stats: ["Articles", "Membres", "Evenements", "Medias"],
        slides: ["Capturer, observer, relacher", "Proteger les ecosystemes aquatiques", "Partager articles, photos et evenements"],
        labels: ["No Kill", "Ecologie", "Communaute"],
        featuresEyebrow: "Fonctionnalites attendues",
        featuresTitle: "Decouvrez les services de notre communaute de peche responsable",
        featureTitles: ["Blog & Actualites", "Especes & Zones de peche", "Evenements & Concours", "Galerie Photos & Videos"],
        featureTexts: [
          "Publication d'articles, partage d'experiences de peche, commentaires et sensibilisation a la protection des milieux aquatiques.",
          "Decouverte des especes de poissons, fiches detaillees, recherche par zones de peche et informations sur la biodiversite.",
          "Participation a des concours, ateliers et rencontres dedies a la peche responsable avec formulaire d'inscription en ligne.",
          "Partage de photos et videos de peche No Kill, validation des contenus par l'administrateur et valorisation des bonnes pratiques."
        ],
        goalsEyebrow: "OBJECTIFS DE LA PLATEFORME",
        goalsTitle: "Promouvoir une peche responsable et preserver la biodiversite aquatique",
        goals: [
          "Creer une communaute engagee autour de la peche No Kill.",
          "Promouvoir les gestes responsables et la protection des milieux aquatiques.",
          "Offrir un espace d'echange convivial, moderne et responsive.",
          "Mettre en valeur des contenus varies : articles, photos, videos, evenements."
        ],
        timeline: ["Preservation de la biodiversite", "Promotion de la pratique No Kill", "Partage des connaissances et experiences", "Developpement d'une communaute durable"],
        formEyebrow: "FORMULAIRE COMMUNAUTAIRE",
        formTitle: "Rejoignez la communaute No Kill",
        formText: "Inscrivez-vous pour recevoir les actualites, participer aux evenements et decouvrir les bonnes pratiques de la peche responsable.",
        nameLabel: "Nom complet :",
        namePlaceholder: "Votre nom",
        emailLabel: "Email :",
        themeLabel: "Theme prefere",
        themeOptions: ["Choisir un theme", "Articles ecologiques", "Evenements et concours", "Especes et zones"],
        subscribe: "S'abonner",
        commitmentEyebrow: "NOTRE ENGAGEMENT",
        commitmentTitle: "Pourquoi rejoindre la communaute No Kill ?",
        commitmentTitles: ["Protection de la biodiversite", "Partage d'experiences", "Evenements communautaires", "Peche responsable"],
        commitmentTexts: [
          "Contribution a la preservation des especes et des milieux aquatiques.",
          "Echange de conseils et de bonnes pratiques entre passionnes.",
          "Participation a des concours, ateliers et activites de sensibilisation.",
          "Promotion de la pratique Catch & Release dans le respect de la nature."
        ]
      }
    },
    ar: {
      nav: ["الرئيسية", "من نحن", "الأنواع والمناطق", "المدونة", "المعرض", "فضاء الأعضاء", "الفعاليات", "اتصال", "الإدارة"],
      footer1: "مجتمع نو كيل - صيد مسؤول - حماية التنوع البيولوجي.",
      footer2: "مقالات - أنواع ومناطق - معرض - فعاليات - مجتمع نو كيل",
      title: "نو كيل للمياه العذبة | الرئيسية",
      home: {
        badge: "صيد مسؤول، تبادل مجتمعي، طبيعة محفوظة",
        title: 'المنصة المجتمعية للصيد البيئي <span>نو كيل</span>',
        text: "اكتشف تجربة غامرة حول صيد نو كيل البيئي: مقالات وفعاليات ومعرض وسائط ومجتمع ملتزم بالحفاظ على التنوع البيولوجي المائي.",
        join: "انضم إلى المجتمع",
        eventsCta: "شاهد الفعاليات",
        stats: ["مقالات", "أعضاء", "فعاليات", "وسائط"],
        slides: ["اصطياد، مراقبة، إطلاق", "حماية الأنظمة البيئية المائية", "مشاركة المقالات والصور والفعاليات"],
        labels: ["نو كيل", "بيئة", "مجتمع"],
        featuresEyebrow: "الميزات المتوقعة",
        featuresTitle: "اكتشف خدمات مجتمع الصيد المسؤول",
        featureTitles: ["مدونة وأخبار", "أنواع ومناطق الصيد", "فعاليات ومسابقات", "معرض صور وفيديوهات"],
        featureTexts: [
          "نشر المقالات ومشاركة تجارب الصيد والتعليقات والتوعية بحماية الأوساط المائية.",
          "اكتشاف أنواع الأسماك وبطاقات تفصيلية والبحث حسب مناطق الصيد.",
          "المشاركة في مسابقات وورشات وأنشطة توعوية مع تسجيل إلكتروني.",
          "مشاركة الصور والفيديوهات وقبول المحتوى من الإدارة."
        ],
        goalsEyebrow: "أهداف المنصة",
        goalsTitle: "تشجيع الصيد المسؤول وحماية التنوع البيولوجي المائي",
        goals: [
          "بناء مجتمع ملتزم حول صيد نو كيل.",
          "تشجيع الممارسات المسؤولة وحماية الأوساط المائية.",
          "توفير مساحة تبادل حديثة ومتجاوبة.",
          "إبراز محتويات متنوعة: مقالات وصور وفيديوهات وفعاليات."
        ],
        timeline: ["الحفاظ على التنوع البيولوجي", "تشجيع ممارسة نو كيل", "تبادل المعارف والتجارب", "تطوير مجتمع مستدام"],
        formEyebrow: "استمارة مجتمعية",
        formTitle: "انضم إلى مجتمع نو كيل",
        formText: "سجّل لتلقي الأخبار والمشاركة في الفعاليات واكتشاف أفضل ممارسات الصيد المسؤول.",
        nameLabel: "الاسم الكامل:",
        namePlaceholder: "اسمك",
        emailLabel: "البريد الإلكتروني:",
        themeLabel: "الموضوع المفضل",
        themeOptions: ["اختر موضوعا", "مقالات بيئية", "فعاليات ومسابقات", "أنواع ومناطق"],
        subscribe: "اشترك",
        commitmentEyebrow: "التزامنا",
        commitmentTitle: "لماذا تنضم إلى مجتمع نو كيل؟",
        commitmentTitles: ["حماية التنوع البيولوجي", "تبادل التجارب", "فعاليات مجتمعية", "صيد مسؤول"],
        commitmentTexts: [
          "المساهمة في الحفاظ على الأنواع والأوساط المائية.",
          "تبادل النصائح والممارسات الجيدة بين المهتمين.",
          "المشاركة في مسابقات وورشات وأنشطة توعوية.",
          "تشجيع ممارسة الصيد والإطلاق باحترام الطبيعة."
        ]
      }
    }
  };

  const pageTranslations = {
    fr: {
      about: {
        title: "No Kill Eau Douce | A propos",
        hero: ["A PROPOS DE NO KILL", "Une communaute engagee pour la peche responsable et la protection des ecosystemes aquatiques", "La plateforme No Kill rassemble les passionnes de peche en eau douce autour de valeurs de respect de la nature, de partage d'experiences et de preservation de la biodiversite."],
        cards: [
          { title: "Presentation de la plateforme", texts: ["La plateforme No Kill est dediee a la promotion de la peche responsable en eau douce. Elle permet aux pecheurs, associations environnementales et passionnes de nature de partager leurs experiences, decouvrir les especes aquatiques et participer a des evenements communautaires.", "Notre objectif est de sensibiliser a la protection des ecosystemes aquatiques tout en favorisant les echanges et le respect des bonnes pratiques de peche."] },
          { title: "Nos valeurs", list: ["Respect de la faune et des ecosystemes aquatiques", "Promotion de la peche responsable No Kill", "Partage des connaissances et experiences entre membres", "Sensibilisation a la protection de l'environnement"] }
        ]
      },
      species: {
        title: "No Kill Eau Douce | Especes & zones",
        hero: ["DECOUVRIR LA BIODIVERSITE AQUATIQUE", "Explorer les especes et les zones de peche", "Decouvrez les principales especes de poissons d'eau douce et les zones de peche adaptees a une pratique responsable du No Kill."],
        search: "Rechercher une espece ou une zone",
        options: ["Toutes les zones", "Riviere", "Lac", "Montagne"],
        empty: "Aucune espece ne correspond a votre recherche.",
        level: "Niveau"
      },
      blog: {
        title: "No Kill Eau Douce | Blog",
        hero: ["BLOG & ACTUALITES", "Actualites et conseils pour une peche responsable", "Decouvrez des articles, conseils et temoignages dedies a la peche No Kill et a la protection des ecosystemes aquatiques."],
        formTitle: "Publier un mini article",
        labels: ["Titre", "Auteur", "Contenu"],
        button: "Ajouter l'article",
        by: "Par",
        commentLabel: "Ajouter un commentaire",
        commentPlaceholder: "saisir votre commentaire",
        publish: "Publier"
      },
      gallery: {
        title: "No Kill Eau Douce | Galerie",
        hero: ["Photos & videos", "Photos et videos de la communaute No Kill", "Decouvrez les photos et videos partagees par les membres afin de valoriser la peche responsable et la preservation des milieux aquatiques."],
        formTitle: "Partager un souvenir",
        labels: ["Titre", "Type", "Zone"],
        mediaOptions: ["Choisir", "Photo", "Video"],
        placeholder: "Lac, riviere, barrage...",
        button: "Publier",
        filterOptions: ["Tous les medias", "Photos", "Videos"],
        type: "Type",
        zone: "Zone",
        approved: "Publication validee par admin.",
        waiting: "En attente de moderation."
      },
      member: {
        title: "No Kill Eau Douce | Espace membre",
        hero: ["COMMUNAUTE NO KILL", "Rejoignez la communaute des pecheurs responsables", "Creez votre compte, echangez avec la communaute et participez aux evenements dedies a la peche responsable."],
        tabs: ["Inscription", "Connexion"],
        registerLabels: ["Nom", "Email", "Mot de passe", "Confirmation"],
        registerButton: "Creer un compte",
        loginLabels: ["Email", "Mot de passe"],
        loginButton: "Se connecter",
        profileTitle: "Mon profil",
        emptyProfile: "Aucun membre connecte. Utilisez l'inscription ou la connexion pour afficher le profil.",
        memberSince: "Membre depuis",
        logout: "Se deconnecter"
      },
      events: {
        title: "No Kill Eau Douce | Evenements",
        hero: ["EVENEMENTS COMMUNAUTAIRES", "Participez aux evenements de la communaute No Kill", "Decouvrez les concours, ateliers et activites de sensibilisation organises pour promouvoir la peche responsable et la protection des milieux aquatiques."],
        formTitle: "Inscription a un evenement",
        labels: ["Nom :", "Email :", "Evenement :"],
        button: "Valider l'inscription",
        choose: "Choisir un evenement",
        seats: "Places disponibles"
      },
      contact: {
        title: "No Kill Eau Douce | Contact & FAQ",
        hero: ["CONTACT & ASSISTANCE", "Nous sommes a votre ecoute", "Une question, une suggestion ou besoin d'aide ? Notre equipe est a votre disposition pour vous accompagner."],
        contactTitle: "Nous contacter",
        labels: ["Nom", "Email", "Message"],
        button: "Envoyer",
        faqTitle: "FAQ",
        questions: ["Pourquoi pratiquer la peche No Kill ?", "Comment participer a un evenement ?", "Qui peut rejoindre la communaute No Kill ?"],
        answers: ["La remise a l'eau du poisson permet de preserver les especes et de proteger la biodiversite aquatique.", "Accedez a la rubrique Evenements, choisissez l'activite souhaitee puis remplissez le formulaire d'inscription.", "Tous les passionnes de peche responsable, les associations environnementales et les amoureux de la nature sont les bienvenus."]
      },
      admin: {
        title: "No Kill Eau Douce | Administration",
        hero: ["Espace administrateur", "Tableau de bord d'administration", "Gestion centralisee des membres, contenus, evenements et statistiques de la communaute No Kill."],
        stats: ["Membres", "Articles", "Medias", "Inscriptions"],
        cards: ["Derniers membres", "Dernieres inscriptions"],
        none: "Aucune inscription pour le moment.",
        unknown: "Evenement inconnu"
      }
    },
    ar: {
      about: {
        title: "نو كيل للمياه العذبة | من نحن",
        hero: ["حول نو كيل", "مجتمع ملتزم بالصيد المسؤول وحماية الأنظمة البيئية المائية", "تجمع منصة نو كيل عشاق الصيد في المياه العذبة حول قيم احترام الطبيعة، مشاركة التجارب، والحفاظ على التنوع البيولوجي."],
        cards: [
          { title: "تقديم المنصة", texts: ["منصة نو كيل مخصصة لتشجيع الصيد المسؤول في المياه العذبة.", "هدفنا هو التوعية بحماية الأنظمة البيئية المائية."] },
          { title: "قيمنا", list: ["احترام الحياة البرية", "تشجيع الصيد المسؤول", "تبادل المعارف", "التوعية بحماية البيئة"] }
        ]
      },
      species: {
        title: "نو كيل للمياه العذبة | الأنواع والمناطق",
        hero: ["اكتشاف التنوع البيولوجي المائي", "استكشف أنواع الأسماك ومناطق الصيد", "اكتشف أهم أنواع أسماك المياه العذبة."],
        search: "ابحث عن نوع أو منطقة",
        options: ["كل المناطق", "النهر", "البحيرة", "الجبل"],
        empty: "لا يوجد أي نوع يطابق بحثك.",
        level: "المستوى"
      },
      blog: {
        title: "نو كيل للمياه العذبة | المدونة",
        hero: ["المدونة والأخبار", "أخبار ونصائح لصيد مسؤول", "اكتشف مقالات ونصائح مخصصة لصيد نو كيل."],
        formTitle: "نشر مقال قصير",
        labels: ["العنوان", "الكاتب", "المحتوى"],
        button: "إضافة المقال",
        by: "بقلم",
        commentLabel: "إضافة تعليق",
        commentPlaceholder: "اكتب تعليقك",
        publish: "نشر"
      },
      gallery: {
        title: "نو كيل للمياه العذبة | المعرض",
        hero: ["صور وفيديوهات", "صور وفيديوهات مجتمع نو كيل", "اكتشف الصور والفيديوهات التي يشاركها الأعضاء."],
        formTitle: "شارك ذكرى",
        labels: ["العنوان", "النوع", "المنطقة"],
        mediaOptions: ["اختر", "صورة", "فيديو"],
        placeholder: "بحيرة، نهر، سد...",
        button: "نشر",
        filterOptions: ["كل الوسائط", "صور", "فيديوهات"],
        type: "النوع",
        zone: "المنطقة",
        approved: "تم قبول النشر من طرف الإدارة.",
        waiting: "في انتظار المراجعة."
      },
      member: {
        title: "نو كيل للمياه العذبة | فضاء الأعضاء",
        hero: ["مجتمع نو كيل", "انضم إلى مجتمع الصيادين المسؤولين", "أنشئ حسابك وشارك في الفعاليات."],
        tabs: ["تسجيل", "دخول"],
        registerLabels: ["الاسم", "البريد الإلكتروني", "كلمة المرور", "التأكيد"],
        registerButton: "إنشاء حساب",
        loginLabels: ["البريد الإلكتروني", "كلمة المرور"],
        loginButton: "تسجيل الدخول",
        profileTitle: "ملفي الشخصي",
        emptyProfile: "لا يوجد عضو متصل.",
        memberSince: "عضو منذ",
        logout: "تسجيل الخروج"
      },
      events: {
        title: "نو كيل للمياه العذبة | الفعاليات",
        hero: ["فعاليات المجتمع", "شارك في فعاليات مجتمع نو كيل", "اكتشف المسابقات والورشات."],
        formTitle: "التسجيل في فعالية",
        labels: ["الاسم :", "البريد الإلكتروني :", "الفعالية :"],
        button: "تأكيد التسجيل",
        choose: "اختر فعالية",
        seats: "الأماكن المتاحة"
      },
      contact: {
        title: "نو كيل للمياه العذبة | اتصال",
        hero: ["اتصال ومساعدة", "نحن نستمع إليك", "لديك سؤال؟ فريقنا رهن إشارتك."],
        contactTitle: "اتصل بنا",
        labels: ["الاسم", "البريد الإلكتروني", "الرسالة"],
        button: "إرسال",
        faqTitle: "الأسئلة الشائعة",
        questions: ["لماذا نمارس صيد نو كيل؟", "كيف أشارك في فعالية؟", "من يمكنه الانضمام؟"],
        answers: ["إرجاع السمكة يحافظ على الأنواع.", "ادخل قسم الفعاليات واختر النشاط.", "كل عشاق الصيد المسؤول مرحب بهم."]
      },
      admin: {
        title: "نو كيل للمياه العذبة | الإدارة",
        hero: ["فضاء الإدارة", "لوحة تحكم الإدارة", "إدارة مركزية للأعضاء والمحتويات."],
        stats: ["أعضاء", "مقالات", "وسائط", "تسجيلات"],
        cards: ["آخر الأعضاء", "آخر التسجيلات"],
        none: "لا توجد تسجيلات حاليا.",
        unknown: "فعالية غير معروفة"
      }
    }
  };

  // ================================================================
  //  TRANSLATION FUNCTIONS
  // ================================================================
  function getLanguage() { return localStorage.getItem(LANGUAGE_KEY) || "fr"; }
  function setText($items, values) { $items.each(function(i) { if (values[i]) $(this).text(values[i]); }); }

  function applyNavTranslations(lang) {
    var t = translations[lang];
    var sel = ['.nav-link[href="index.html"]','.nav-link[href="a-propos.html"]','.nav-link[href="especes-zones.html"]','.nav-link[href="blog.html"]','.nav-link[href="galerie.html"]','.nav-link[href="espace-membre.html"]','.nav-link[href="evenements.html"]','.nav-link[href="contact.html"]','.site-navbar a[href="admin.html"]'];
    sel.forEach(function(s, i) { $(s).text(t.nav[i]); });
    $(".site-footer p").eq(0).text(t.footer1);
    $(".site-footer p").eq(1).text(t.footer2);
  }

  function applyHomeTranslations(lang) {
    if ($("body").data("page") !== "home") return;
    var h = translations[lang].home;
    document.title = translations[lang].title;
    $(".hero-badge").text(h.badge);
    $(".hero-title").html(h.title);
    $(".hero-text").text(h.text);
    $('.hero-section a[href="espace-membre.html"]').text(h.join);
    $('.hero-section a[href="evenements.html"]').text(h.eventsCta);
    setText($(".stat-box span"), h.stats);
    setText($(".carousel-item .small-label b"), h.labels);
    setText($(".carousel-item h3 .x"), h.slides);
    $(".section-intro .eyebrow").text(h.featuresEyebrow);
    $(".section-intro h2").text(h.featuresTitle);
    setText($(".feature-card h3"), h.featureTitles);
    setText($(".feature-card p"), h.featureTexts);
    $(".glass-panel .eyebrow").text(h.goalsEyebrow);
    $(".glass-panel h2").text(h.goalsTitle);
    setText($(".check-list li"), h.goals);
    $(".timeline-step").each(function(i) {
      $(this).contents().filter(function() { return this.nodeType === 3; }).remove();
      if (!$(this).find(".timeline-text").length) $(this).append(' <span class="timeline-text"></span>');
      $(this).find(".timeline-text").text(h.timeline[i]);
    });
    $(".newsletter-card .eyebrow").text(h.formEyebrow);
    $(".newsletter-card h2").first().text(h.formTitle);
    $(".newsletter-card > div > p:not(.eyebrow)").text(h.formText);
    $('label[for="newsletterName"]').text(h.nameLabel);
    $("#newsletterName").attr("placeholder", h.namePlaceholder);
    $('label[for="newsletterEmail"]').text(h.emailLabel);
    $('label[for="newsletterTheme"]').text(h.themeLabel);
    $("#newsletterTheme option").each(function(i) { $(this).text(h.themeOptions[i]); });
    $('#newsletterForm button[type="submit"]').text(h.subscribe);
    $(".mini-dashboard .eyebrow").text(h.commitmentEyebrow);
    $(".mini-dashboard h2").text(h.commitmentTitle);
    setText($(".mini-item strong"), h.commitmentTitles);
    setText($(".mini-item span"), h.commitmentTexts);
  }

  function applyHeroText(text) {
    $(".page-hero .eyebrow").text(text.hero[0]);
    $(".page-hero h1").text(text.hero[1]);
    $(".page-hero p:not(.eyebrow)").text(text.hero[2]);
  }

  function applyInnerPageTranslations(lang) {
    var page = $("body").data("page");
    var text = pageTranslations[lang] && pageTranslations[lang][page];
    if (!text) return;
    document.title = text.title;
    applyHeroText(text);
    if (page === "about") {
      $(".content-card").eq(0).find("h2").text(text.cards[0].title);
      setText($(".content-card").eq(0).find("p"), text.cards[0].texts);
      $(".content-card").eq(1).find("h2").text(text.cards[1].title);
      setText($(".content-card").eq(1).find(".check-list li"), text.cards[1].list);
    }
    if (page === "species") {
      $("#speciesSearch").attr("placeholder", text.search);
      setText($("#zoneFilter option"), text.options);
      $("#speciesEmpty").text(text.empty);
      $(".species-body .tag-line").each(function() {
        var cur = $(this).text().split(":").pop().trim();
        $(this).text(text.level + ": " + cur);
      });
    }
    if (page === "blog") {
      $(".sticky-card h2").text(text.formTitle);
      setText($("#articleForm .form-label"), text.labels);
      $('#articleForm button[type="submit"]').text(text.button);
      $(".article-meta").each(function() { $(this).text($(this).text().replace(/^Par|^بقلم/, text.by)); });
      $(".comment-form .form-label").text(text.commentLabel);
      $(".comment-input").attr("placeholder", text.commentPlaceholder);
      $(".comment-form button").text(text.publish);
    }
    if (page === "gallery") {
      $(".sticky-card h2").text(text.formTitle);
      setText($("#mediaForm .form-label"), text.labels);
      setText($("#mediaType option"), text.mediaOptions);
      $("#mediaZone").attr("placeholder", text.placeholder);
      $('#mediaForm button[type="submit"]').text(text.button);
      setText($("#galleryFilter option"), text.filterOptions);
      $(".gallery-body .meta-line").each(function() {
        var parts = $(this).text().split("|");
        var tv = parts[0] ? parts[0].split(":").pop().trim() : "";
        var zv = parts[1] ? parts[1].split(":").pop().trim() : "";
        $(this).text(text.type + ": " + tv + " | " + text.zone + ": " + zv);
      });
      $(".gallery-body p.mb-0").each(function() {
        var isW = $(this).text().includes("attente") || $(this).text().includes("انتظار");
        $(this).text(isW ? text.waiting : text.approved);
      });
    }
    if (page === "member") {
      setText($("#memberTabs .nav-link"), text.tabs);
      setText($("#registerForm .form-label"), text.registerLabels);
      $('#registerForm button[type="submit"]').text(text.registerButton);
      setText($("#loginForm .form-label"), text.loginLabels);
      $('#loginForm button[type="submit"]').text(text.loginButton);
      $(".content-card h2").last().text(text.profileTitle);
      if ($("#memberProfile").text().includes("Aucun membre") || $("#memberProfile").text().includes("لا يوجد")) {
        $("#memberProfile").html("<p>" + text.emptyProfile + "</p>");
      }
      $("#logoutBtn").text(text.logout);
      $("#memberProfile span").each(function() {
        if ($(this).text().includes("Membre depuis") || $(this).text().includes("عضو منذ"))
          $(this).text($(this).text().replace(/^Membre depuis|^عضو منذ/, text.memberSince));
      });
    }
    if (page === "events") {
      $(".sticky-card h2").text(text.formTitle);
      setText($("#eventForm .form-label"), text.labels);
      $('#eventForm button[type="submit"]').text(text.button);
      $("#eventSelect option").first().text(text.choose);
      $(".event-body p.mb-0").each(function() {
        var v = $(this).text().split(":").pop().trim();
        $(this).text(text.seats + ": " + v);
      });
    }
    if (page === "contact") {
      $(".content-card").eq(0).find("h2").text(text.contactTitle);
      setText($("#contactForm .form-label"), text.labels);
      $('#contactForm button[type="submit"]').text(text.button);
      $(".content-card").eq(1).find("h2").text(text.faqTitle);
      setText($("#faqAccordion .accordion-button"), text.questions);
      setText($("#faqAccordion .accordion-body"), text.answers);
    }
    if (page === "admin") {
      setText($(".admin-stat span"), text.stats);
      setText($(".content-card h2"), text.cards);
      $("#adminRegistrationsList p").text(text.none);
    }
  }

  function applyLanguage(lang) {
    var isAr = lang === "ar";
    $("html").attr("lang", lang);
    $("body").attr("dir", isAr ? "rtl" : "ltr");
    $(".lang-option").removeClass("active");
    $(".lang-option[data-lang-label='" + lang + "']").addClass("active");
    applyNavTranslations(lang);
    applyHomeTranslations(lang);
    applyInnerPageTranslations(lang);
  }

  function initLanguageSwitcher() {
    $(document).on("click", "#languageToggle", function() {
      var next = getLanguage() === "ar" ? "fr" : "ar";
      localStorage.setItem(LANGUAGE_KEY, next);
      applyLanguage(next);
    });
  }


  // ================================================================
  //  LAYOUT: navbar, footer
  // ================================================================
  function sharedNavbar() {
    return '<nav class="navbar navbar-expand-lg navbar-dark sticky-top site-navbar"><div class="container"><a class="navbar-brand d-flex align-items-center gap-2" href="index.html"><span class="brand-mark"><i class="bi bi-water"></i></span><span>No Kill Fishing</span></a><button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav"><span class="navbar-toggler-icon"></span></button><div class="collapse navbar-collapse" id="mainNav"><ul class="navbar-nav ms-auto align-items-lg-center gap-lg-2"><li class="nav-item"><a class="nav-link" href="index.html">Accueil</a></li><li class="nav-item"><a class="nav-link" href="a-propos.html">A propos</a></li><li class="nav-item"><a class="nav-link" href="especes-zones.html">Especes & zones</a></li><li class="nav-item"><a class="nav-link" href="blog.html">Blog</a></li><li class="nav-item"><a class="nav-link" href="galerie.html">Galerie</a></li><li class="nav-item"><a class="nav-link" href="espace-membre.html">Espace membre</a></li><li class="nav-item"><a class="nav-link" href="evenements.html">Evenements</a></li><li class="nav-item"><a class="nav-link" href="contact.html">Contact / FAQ</a></li><li class="nav-item"><a class="btn btn-sm btn-outline-light rounded-pill px-3" href="admin.html">Admin</a></li><li class="nav-item nav-lang"><button class="lang-switcher" type="button" id="languageToggle" aria-label="Changer la langue"><span class="lang-option active" data-lang-label="fr">FR</span><span class="lang-option" data-lang-label="ar">AR</span></button></li></ul></div></div></nav>';
  }
  function sharedFooter() {
    return '<footer class="site-footer"><div class="container d-flex flex-column flex-lg-row justify-content-between gap-3"><p class="mb-0">Communaute No Kill - Peche responsable - Protection de la biodiversite.</p><p class="mb-0">Articles - Especes & zones - Galerie - Evenements - Communaute No Kill</p></div></footer>';
  }
  function includeLayout() {
    $('[data-include="navbar"]').replaceWith(sharedNavbar());
    $('[data-include="footer"]').replaceWith(sharedFooter());
    var page = $("body").data("page");
    var fn = window.location.pathname.split("/").pop() || "index.html";
    $('.nav-link[href$="' + fn + '"]').addClass("active");
    if (page === "home") $('.nav-link[href="index.html"]').addClass("active");
  }

  // ================================================================
  //  HOME PAGE: counters + newsletter
  // ================================================================
  function updateCounters() {
    var s = _d.stats || {};
    var targets = {
      heroArticles: s.articles || _d.articles.length || 0,
      heroMembers: s.membres || _d.members.length || 0,
      heroEvents: s.evenements || _d.events.length || 0,
      heroMedia: s.media || _d.media.length || 0
    };
    Object.keys(targets).forEach(function(id) {
      var $el = $("#" + id);
      var target = targets[id];
      $el.attr("data-target", target);
      animateCounter($el, target);
    });
  }

  function animateCounter($el, target) {
    if (target <= 0) { $el.text("0"); return; }
    var duration = 1400;
    var startTime = null;
    var startVal = 0;
    $el.closest(".stat-box").addClass("counting");
    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.floor(startVal + (target - startVal) * eased);
      $el.text(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        $el.text(target);
      }
    }
    requestAnimationFrame(step);
  }

  function initNewsletter() {
    $("#newsletterForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var $n = $("#newsletterName"), $em = $("#newsletterEmail"), $th = $("#newsletterTheme");
      setFieldState($n, $n.val().trim().length < 3 ? "Le nom doit contenir au moins 3 caracteres." : "");
      setFieldState($em, validEmail($em.val().trim()) ? "" : "Veuillez saisir un email valide.");
      setFieldState($th, $th.val() ? "" : "Veuillez choisir un theme.");
      if ($(".is-invalid").length) { setFeedback("#newsletterFeedback", "Le formulaire contient des erreurs.", "error"); return; }
      var res = await api("subscribe_newsletter", "POST", { nom: $n.val().trim(), email: $em.val().trim(), theme: $th.val() });
      if (res.success) { setFeedback("#newsletterFeedback", "Merci " + $n.val().trim() + ", votre abonnement est enregistre.", "success"); this.reset(); }
      else { setFeedback("#newsletterFeedback", res.message || "Erreur.", "error"); }
    });
  }

  // ================================================================
  //  SPECIES PAGE
  // ================================================================
  function renderSpecies() {
    var admin = _adminAuth;
    var search = ($("#speciesSearch").val() || "").trim().toLowerCase();
    var zone = $("#zoneFilter").val() || "all";
    var filtered = _d.species.filter(function(item) {
      var inS = item.name.toLowerCase().includes(search) || item.zone.toLowerCase().includes(search) || item.description.toLowerCase().includes(search);
      var inZ = zone === "all" || item.zone === zone;
      return inS && inZ;
    });
    $("#speciesGrid").html(filtered.map(function(item) {
      return '<div class="col-md-6 col-xl-4"><article class="species-card nk-reveal"><div class="species-band"><span>' + escapeHtml(item.zone) + '</span></div><div class="species-body"><div class="d-flex justify-content-between align-items-start gap-2"><h3>' + escapeHtml(item.name) + '</h3></div><p>' + escapeHtml(item.description) + '</p><p class="tag-line mb-0">Niveau: ' + escapeHtml(item.difficulty) + '</p></div></article></div>';
    }).join(""));
    $("#speciesEmpty").toggleClass("d-none", filtered.length !== 0);
    initCinemaAnimations();
  }

  function initSpeciesPage() {
    if (!$("#speciesGrid").length) return;
    renderSpecies();
    $("#speciesSearch, #zoneFilter").on("input change", function() { renderSpecies(); });
  }

  // ================================================================
  //  BLOG PAGE: articles + comments
  // ================================================================
  function renderArticles() {
    var admin = _adminAuth;
    var currentEmail = _d.currentMember ? _d.currentMember.email.toLowerCase() : null;
    var visible = admin ? _d.articles : _d.articles.filter(function(a) { return a.approved !== false; });
    var html = visible.map(function(article) {
      var isAuthor = currentEmail && article.authorEmail && article.authorEmail.toLowerCase() === currentEmail;
      var status = article.approved === false ? '<span class="nk-status nk-status-wait">En attente admin</span>' : '<span class="nk-status nk-status-ok">Valide</span>';
      return '<article class="article-card nk-reveal"><div class="article-body"><div class="d-flex justify-content-between align-items-start gap-2 mb-1"><div><h2 class="mb-0">' + escapeHtml(article.title) + '</h2><p class="article-meta mb-0">Par ' + escapeHtml(article.author) + ' ' + (admin ? status : '') + '</p></div><div class="nk-admin-actions">' +
        ((admin || isAuthor) ? '<button class="nk-btn-edit" data-form="article" data-id="' + article.id + '" title="Modifier"><i class="bi bi-pencil"></i> Modifier</button>' : '') +
        (admin ? '<button class="nk-admin-action" data-admin-action="delete-article" data-id="' + article.id + '" type="button"><i class="bi bi-trash3"></i>Supprimer</button>' : '') +
        (admin && article.approved === false ? '<button class="nk-admin-action" data-admin-action="approve-article" data-id="' + article.id + '" type="button"><i class="bi bi-check2-circle"></i>Valider</button>' : '') +
        '</div></div><p class="mt-2">' + escapeHtml(article.content) + '</p><div class="vstack gap-2 mt-3">' +
        article.comments.map(function(c, ci) {
          var text = typeof c === "object" ? c.text : c;
          var author = typeof c === "object" ? c.author : null;
          var authorEmail = typeof c === "object" ? c.authorEmail : null;
          var date = typeof c === "object" ? c.date : null;
          var isMine = currentEmail && authorEmail && authorEmail.toLowerCase() === currentEmail;
          return '<div class="comment-box d-flex justify-content-between align-items-start gap-2"><div>' +
            (author ? '<span class="comment-author"><i class="bi bi-person-fill"></i> ' + escapeHtml(author) + '</span>' : '') +
            '<span class="comment-text d-block">' + escapeHtml(text) + '</span>' +
            (date ? '<span class="comment-date"><i class="bi bi-clock"></i> ' + escapeHtml(date) + '</span>' : '') +
            '</div>' + ((isMine || admin) ? '<button class="nk-btn-del-comment" data-article="' + article.id + '" data-ci="' + ci + '" data-comment-id="' + (c.id||'') + '" title="Supprimer"><i class="bi bi-trash3"></i></button>' : '') + '</div>';
        }).join("") +
        '</div><form class="comment-form mt-3" data-id="' + article.id + '"><label class="form-label">Ajouter un commentaire</label><div class="input-group"><input class="form-control comment-input" type="text" placeholder="Saisir votre commentaire..."><button class="btn btn-outline-success" type="submit">Publier</button></div><div class="small text-danger mt-2 comment-error"></div></form></div></article>';
    }).join("");
    $("#blogArticles").html(html || '<div class="alert alert-warning">Aucun article valide pour le moment.</div>');
    initCinemaAnimations();
  }

  function initBlogPage() {
    if (!$("#blogArticles").length) return;
    renderArticles();

    // Add article
    $("#articleForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var $t = $("#articleTitle"), $a = $("#articleAuthor"), $c = $("#articleContent");
      setFieldState($t, $t.val().trim().length < 5 ? "Le titre doit contenir au moins 5 caracteres." : "");
      setFieldState($a, $a.val().trim().length < 3 ? "Veuillez saisir un auteur valide." : "");
      setFieldState($c, $c.val().trim().length < 25 ? "Le contenu doit depasser 25 caracteres." : "");
      if ($(".is-invalid").length) { setFeedback("#articleFeedback", "Merci de corriger les erreurs.", "error"); return; }
      var res = await api("add_article", "POST", { titre: $t.val().trim(), auteur: $a.val().trim(), contenu: $c.val().trim() });
      if (res.success) {
        setFeedback("#articleFeedback", res.message || "Article soumis pour validation.", "success");
        this.reset();
        await reloadArticles(); renderArticles();
        var st = await api("get_stats"); if (st.success) { _d.stats = st.data; updateCounters(); }
      } else { setFeedback("#articleFeedback", res.message || "Erreur.", "error"); }
    });

    // Add comment
    $(document).off("submit.nkComment").on("submit.nkComment", ".comment-form", async function(e) {
      e.preventDefault();
      var artId = Number($(this).data("id"));
      var $inp = $(this).find(".comment-input");
      var $err = $(this).find(".comment-error");
      var msg = $inp.val().trim();
      if (msg.length < 4) { $err.text("Le commentaire doit contenir au moins 4 caracteres."); return; }
      var res = await api("add_comment", "POST", { id_article: artId, contenu: msg });
      if (res.success) { $inp.val(""); await reloadArticles(); renderArticles(); }
      else { $err.text(res.message || "Erreur."); }
    });

    // Delete comment
    $(document).off("click.nkDelCom").on("click.nkDelCom", ".nk-btn-del-comment", async function() {
      var comId = $(this).data("comment-id");
      if (!comId) { await reloadArticles(); renderArticles(); return; }
      var res = await api("delete_comment", "POST", { id: comId });
      if (res.success) { await reloadArticles(); renderArticles(); }
    });
  }

  async function reloadArticles() {
    var r = await api("get_articles");
    if (r.success) _d.articles = (r.data || []).map(function(a) {
      return { id: a.id, title: a.titre, author: a.auteur, authorEmail: a.auteur_email, content: a.contenu, approved: a.approved,
        comments: (a.comments||[]).map(function(c) { return { id: c.id, text: c.text, author: c.author, authorEmail: c.authorEmail, date: c.date }; })
      };
    });
  }

  // ================================================================
  //  GALLERY PAGE
  // ================================================================
  function renderGallery() {
    var admin = _adminAuth;
    var filter = $("#galleryFilter").val() || "all";
    var source = admin ? _d.media : _d.media.filter(function(m) { return m.approved !== false; });
    var items = source.filter(function(m) { return filter === "all" || m.type === filter; });
    var visuals = { photo: ["gallery-river.png","gallery-release.png","gallery-ecosystem.png"], video: ["gallery-community.png","gallery-ecosystem.png"] };
    $("#galleryGrid").html(items.map(function(item, i) {
      var type = item.type === "video" ? "video" : "photo";
      var image = item.url || visuals[type][i % visuals[type].length];
      var label = type === "video" ? "Video No Kill" : "Photo No Kill";
      return '<div class="col-md-6"><article class="gallery-card nk-reveal"><div class="gallery-visual ' + (type==="photo"?"gallery-photo":"gallery-video") + '" style="background-image:url(\'' + image + '\')"><span class="gallery-badge">' + label + '</span>' +
        (type==="video" ? '<span class="gallery-play"><i class="bi bi-play-fill"></i></span>' : '<span class="gallery-play"><i class="bi bi-camera"></i></span>') +
        '</div><div class="gallery-body"><div class="d-flex justify-content-between align-items-start gap-2 mb-1"><h3 class="mb-0">' + escapeHtml(item.title) + '</h3><div class="nk-admin-actions">' +
        (admin ? '<button class="nk-admin-action" data-admin-action="delete-media" data-id="' + item.id + '" type="button"><i class="bi bi-trash3"></i>Supprimer</button>' : '') +
        (admin && item.approved === false ? '<button class="nk-admin-action" data-admin-action="approve-media" data-id="' + item.id + '" type="button"><i class="bi bi-check2-circle"></i>Valider</button>' : '') +
        '</div></div><p class="meta-line">Type: ' + escapeHtml(item.type) + ' | Zone: ' + escapeHtml(item.zone) + ' | Par ' + escapeHtml(item.author||"Anonyme") + '</p><p class="mb-0">' + (item.approved ? "Publication validee par admin." : "En attente de moderation.") + '</p></div></article></div>';
    }).join("") || '<div class="col-12"><div class="alert alert-warning">Aucun media valide.</div></div>');
    initCinemaAnimations();
  }

  function initGalleryPage() {
    if (!$("#galleryGrid").length) return;
    renderGallery();
    $("#galleryFilter").off("change").on("change", function() { renderGallery(); });

    // Upload media
    $("#mediaForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var $t = $("#mediaTitle"), $a = $("#mediaAuthor"), $ty = $("#mediaType"), $z = $("#mediaZone");
      setFieldState($t, $t.val().trim().length < 3 ? "Le titre est trop court." : "");
      setFieldState($a, $a.val().trim().length < 2 ? "Veuillez indiquer votre nom." : "");
      setFieldState($ty, $ty.val() ? "" : "Veuillez choisir un type.");
      setFieldState($z, $z.val().trim().length < 2 ? "Veuillez indiquer une zone valide." : "");
      if ($(".is-invalid").length) { setFeedback("#mediaFeedback", "Corrigez les erreurs.", "error"); return; }
      var fd = new FormData();
      fd.append("titre", $t.val().trim());
      fd.append("auteur", $a.val().trim());
      fd.append("type", $ty.val());
      fd.append("zone", $z.val().trim());
      var fileInput = $("#mediaFile")[0];
      if (fileInput && fileInput.files && fileInput.files[0]) fd.append("fichier", fileInput.files[0]);
      var res = await api("upload_media", "POST", fd, true);
      if (res.success) {
        setFeedback("#mediaFeedback", res.message || "Media soumis pour validation.", "success");
        this.reset(); $("#mediaPreviewWrap").addClass("d-none");
        await reloadMedia(); renderGallery();
        var st = await api("get_stats"); if (st.success) { _d.stats = st.data; updateCounters(); }
      } else { setFeedback("#mediaFeedback", res.message || "Erreur.", "error"); }
    });

    $("#mediaFile").off("change").on("change", function() {
      var file = this.files && this.files[0];
      $("#mediaPreviewWrap").toggleClass("d-none", !file);
      $("#mediaPreviewImg, #mediaPreviewVid").addClass("d-none").attr("src", "");
      if (!file) return;
      var url = URL.createObjectURL(file);
      if (file.type.startsWith("image/")) $("#mediaPreviewImg").attr("src", url).removeClass("d-none");
      else if (file.type.startsWith("video/")) $("#mediaPreviewVid").attr("src", url).removeClass("d-none");
    });
  }

  async function reloadMedia() {
    var r = await api("get_media");
    if (r.success) _d.media = (r.data||[]).map(function(m) {
      return { id: m.id, title: m.titre, author: m.auteur, type: m.type, zone: m.zone, approved: m.approved, url: m.url_media };
    });
  }


  // ================================================================
  //  MEMBER PAGE: register, login, profile, logout
  // ================================================================
  function renderProfile() {
    var member = _d.currentMember;
    if (!member) {
      $("#memberProfile").html('<p class="text-muted small">Aucun membre connecte. Utilisez l\'inscription ou la connexion.</p>');
      return;
    }
    var initials = member.name.split(" ").map(function(p) { return p[0]; }).join("").slice(0,2).toUpperCase();
    $("#memberProfile").html(
      '<div id="profileView"><div class="profile-avatar">' + escapeHtml(initials) + '</div>' +
      '<strong class="d-block mt-2 fs-5">' + escapeHtml(member.name) + '</strong>' +
      '<span class="d-block text-muted small">' + escapeHtml(member.email) + '</span>' +
      '<span class="d-block text-muted small mt-1"><i class="bi bi-calendar3 me-1"></i>Membre depuis ' + escapeHtml(member.joinedAt||"") + '</span>' +
      '<div class="d-flex gap-2 mt-3 flex-wrap">' +
      '<button id="showEditProfileBtn" class="nk-btn-edit flex-grow-1"><i class="bi bi-pencil"></i> Modifier mes informations</button>' +
      '<button id="logoutBtn" class="btn btn-outline-danger btn-sm rounded-pill px-3 flex-grow-1"><i class="bi bi-box-arrow-right me-1"></i>Deconnexion</button>' +
      '</div></div>' +
      '<div id="profileEditForm" style="display:none;" class="mt-3"><h6 class="nk-edit-form-title"><i class="bi bi-pencil-square me-1"></i>Modifier mes informations</h6>' +
      '<div class="mb-2"><label class="form-label small fw-semibold" for="editProfileName">Nom complet</label><input id="editProfileName" class="form-control form-control-sm" type="text" value="' + escapeHtml(member.name) + '"><div class="invalid-feedback"></div></div>' +
      '<div class="mb-2"><label class="form-label small fw-semibold" for="editProfileEmail">Email</label><input id="editProfileEmail" class="form-control form-control-sm" type="email" value="' + escapeHtml(member.email) + '"><div class="invalid-feedback"></div></div>' +
      '<div class="mb-3"><label class="form-label small fw-semibold" for="editProfilePassword">Nouveau mot de passe <span class="fw-normal text-muted">(optionnel, min. 8 car.)</span></label><input id="editProfilePassword" class="form-control form-control-sm" type="password" placeholder="Laisser vide pour ne pas changer"></div>' +
      '<div class="d-flex gap-2"><button id="saveProfileBtn" class="btn btn-success btn-sm rounded-pill px-4 flex-grow-1"><i class="bi bi-check-lg me-1"></i>Enregistrer</button><button id="cancelEditProfileBtn" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Annuler</button></div>' +
      '<div id="editProfileFeedback" class="form-feedback mt-2"></div></div>'
    );
  }

  function initMemberPage() {
    if (!$("#registerForm").length) return;
    renderProfile();

    // Register
    $("#registerForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var $n = $("#registerName"), $em = $("#registerEmail"), $p = $("#registerPassword"), $c = $("#registerConfirm");
      setFieldState($n, $n.val().trim().length < 3 ? "Le nom doit contenir au moins 3 caracteres." : "");
      setFieldState($em, validEmail($em.val().trim()) ? "" : "Email invalide.");
      setFieldState($p, $p.val().trim().length < 8 ? "Le mot de passe doit contenir au moins 8 caracteres." : "");
      setFieldState($c, $c.val() === $p.val() ? "" : "La confirmation ne correspond pas.");
      if ($(".is-invalid").length) { setFeedback("#registerFeedback", "Inscription impossible.", "error"); return; }
      var res = await api("register_member", "POST", { nom: $n.val().trim(), email: $em.val().trim(), mot_de_passe: $p.val(), confirmation: $c.val() });
      if (res.success) {
        _d.currentMember = res.data;
        setFeedback("#registerFeedback", res.message || "Compte cree.", "success");
        this.reset(); renderProfile();
        var st = await api("get_stats"); if (st.success) { _d.stats = st.data; updateCounters(); }
      } else { setFeedback("#registerFeedback", res.message || "Erreur.", "error"); }
    });

    // Login
    $("#loginForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var $em = $("#loginEmail"), $p = $("#loginPassword");
      setFieldState($em, validEmail($em.val().trim()) ? "" : "Email invalide.");
      setFieldState($p, $p.val().trim() ? "" : "Mot de passe obligatoire.");
      if ($(".is-invalid").length) { setFeedback("#loginFeedback", "Completez le formulaire.", "error"); return; }
      var res = await api("login_member", "POST", { email: $em.val().trim(), mot_de_passe: $p.val() });
      if (res.success) {
        _d.currentMember = res.data;
        setFeedback("#loginFeedback", res.message || "Connexion reussie.", "success");
        this.reset(); renderProfile();
      } else { setFeedback("#loginFeedback", res.message || "Email ou mot de passe incorrect.", "error"); }
    });

    // Show edit form
    $(document).on("click", "#showEditProfileBtn", function() { $("#profileView").hide(); $("#profileEditForm").slideDown(220); });
    $(document).on("click", "#cancelEditProfileBtn", function() { $("#profileEditForm").slideUp(200, function() { $("#profileView").show(); }); });

    // Save profile
    $(document).on("click", "#saveProfileBtn", async function() {
      var $n = $("#editProfileName"), $e = $("#editProfileEmail"), $p = $("#editProfilePassword");
      setFieldState($n, $n.val().trim().length < 3 ? "Le nom doit contenir au moins 3 caracteres." : "");
      setFieldState($e, validEmail($e.val().trim()) ? "" : "Email invalide.");
      if ($n.hasClass("is-invalid") || $e.hasClass("is-invalid")) { setFeedback("#editProfileFeedback", "Corrigez les erreurs.", "error"); return; }
      if ($p.val() && $p.val().length < 8) { setFeedback("#editProfileFeedback", "Mot de passe: minimum 8 caracteres.", "error"); return; }
      var body = { nom: $n.val().trim(), email: $e.val().trim() };
      if ($p.val()) body.mot_de_passe = $p.val();
      var res = await api("update_profile", "POST", body);
      if (res.success) {
        _d.currentMember = res.data;
        setFeedback("#editProfileFeedback", res.message || "Profil mis a jour.", "success");
        renderProfile();
      } else { setFeedback("#editProfileFeedback", res.message || "Erreur.", "error"); }
    });

    // Logout
    $(document).on("click", "#logoutBtn", async function() {
      await api("logout_member", "POST");
      _d.currentMember = null;
      renderProfile();
    });
  }

  // ================================================================
  //  EVENTS PAGE
  // ================================================================
  function renderEvents() {
    var admin = _adminAuth;
    $("#eventsGrid").html(_d.events.map(function(item) {
      return '<div class="col-md-6"><article class="event-card nk-reveal"><div class="event-band"><span>' + escapeHtml(item.date) + '</span></div><div class="event-body"><div class="d-flex justify-content-between align-items-start gap-2"><h3>' + escapeHtml(item.title) + '</h3><div class="nk-admin-actions">' +
        (admin ? '<button class="nk-admin-action" data-admin-action="delete-event" data-id="' + item.id + '" type="button"><i class="bi bi-trash3"></i>Supprimer</button>' : '') +
        '</div></div><p>' + escapeHtml(item.place) + '</p><p class="mb-0">Places disponibles: ' + escapeHtml(item.seats) + '</p></div></article></div>';
    }).join(""));
    $("#eventSelect").html('<option value="">Choisir un evenement</option>' + _d.events.map(function(item) {
      return '<option value="' + item.id + '">' + escapeHtml(item.title) + ' - ' + escapeHtml(item.place) + '</option>';
    }).join(""));
    initCinemaAnimations();
  }

  function initEventsPage() {
    if (!$("#eventsGrid").length) return;
    renderEvents();

    $("#eventForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var $n = $("#eventMemberName"), $em = $("#eventMemberEmail"), $ev = $("#eventSelect");
      setFieldState($n, $n.val().trim().length < 3 ? "Nom invalide." : "");
      setFieldState($em, validEmail($em.val().trim()) ? "" : "Email invalide.");
      setFieldState($ev, $ev.val() ? "" : "Choisissez un evenement.");
      if ($(".is-invalid").length) { setFeedback("#eventFeedback", "Le formulaire contient des erreurs.", "error"); return; }
      var res = await api("add_registration", "POST", { id_event: Number($ev.val()), nom: $n.val().trim(), email: $em.val().trim() });
      if (res.success) { setFeedback("#eventFeedback", res.message || "Inscription enregistree.", "success"); this.reset(); }
      else { setFeedback("#eventFeedback", res.message || "Erreur.", "error"); }
    });
  }

  // ================================================================
  //  CONTACT PAGE
  // ================================================================
  function initContactPage() {
    if (!$("#contactForm").length) return;
    if (_d.currentMember) {
      $("#contactName").val(_d.currentMember.name);
      $("#contactEmail").val(_d.currentMember.email);
    }
    $("#contactForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var $n = $("#contactName"), $em = $("#contactEmail"), $msg = $("#contactMessage");
      setFieldState($n, $n.val().trim().length < 3 ? "Nom trop court." : "");
      setFieldState($em, validEmail($em.val().trim()) ? "" : "Email invalide.");
      setFieldState($msg, $msg.val().trim().length < 10 ? "Le message doit contenir au moins 10 caracteres." : "");
      if ($(".is-invalid").length) { setFeedback("#contactFeedback", "Corrigez les erreurs.", "error"); return; }
      var res = await api("send_contact", "POST", { nom: $n.val().trim(), email: $em.val().trim(), message: $msg.val().trim() });
      if (res.success) {
        setFeedback("#contactFeedback", res.message || "Message envoye.", "success");
        this.reset();
        if (_d.currentMember) { $("#contactName").val(_d.currentMember.name); $("#contactEmail").val(_d.currentMember.email); }
      } else { setFeedback("#contactFeedback", res.message || "Erreur.", "error"); }
    });
  }

  // ================================================================
  //  ADMIN PAGE
  // ================================================================
  function adminOnlyButton(label, action, id, icon) {
    if (!_adminAuth) return "";
    return '<button class="nk-admin-action" data-admin-action="' + action + '" data-id="' + id + '" type="button"><i class="bi ' + icon + '"></i>' + label + '</button>';
  }

  function renderAdminList(items, empty, renderer) {
    return items.length ? items.map(renderer).join("") : '<p class="nk-empty">' + empty + '</p>';
  }

  function renderAdminPage() {
    var s = _d.stats || {};
    $("#adminMembers").text(s.membres || _d.members.length);
    $("#adminArticles").text(s.articles || _d.articles.length);
    $("#adminMedia").text(s.media || _d.media.length);
    $("#adminRegistrations").text(_d.registrations.length);
    if ($("#adminNewsletters").length) $("#adminNewsletters").text(_d.newsletters.length);

    $("#adminMembersList").html(renderAdminList(_d.members.slice().reverse(), "Aucun membre.", function(m) {
      return '<div class="admin-list-item"><strong>' + escapeHtml(m.name) + '</strong><span>' + escapeHtml(m.email) + ' · ' + escapeHtml(m.joinedAt||"") + '</span><div class="nk-admin-actions">' + adminOnlyButton("Supprimer","delete-member",m.id||m.email,"bi-trash3") + '</div></div>';
    }));

    $("#adminRegistrationsList").html(renderAdminList(_d.registrations.slice().reverse(), "Aucune inscription.", function(r) {
      return '<div class="admin-list-item"><strong>' + escapeHtml(r.name) + '</strong><span>' + escapeHtml(r.eventTitle||"Evenement inconnu") + ' · ' + escapeHtml(r.email) + '</span><div class="nk-admin-actions">' + adminOnlyButton("Supprimer","delete-registration",r.id,"bi-trash3") + '</div></div>';
    }));

    if ($("#adminArticlesList").length) {
      $("#adminArticlesList").html(renderAdminList(_d.articles, "Aucun article.", function(a) {
        return '<div class="admin-list-item"><strong>' + escapeHtml(a.title) + '</strong><span>' + escapeHtml(a.author) + ' · ' + (a.approved===false?"En attente":"Valide") + '</span><div class="nk-admin-actions">' +
          (a.approved===false ? adminOnlyButton("Valider","approve-article",a.id,"bi-check2-circle") : '') +
          adminOnlyButton("Supprimer","delete-article",a.id,"bi-trash3") + '</div></div>';
      }));
    }

    if ($("#adminMediaList").length) {
      $("#adminMediaList").html(renderAdminList(_d.media, "Aucun media.", function(m) {
        return '<div class="admin-list-item"><strong>' + escapeHtml(m.title) + '</strong><span>' + escapeHtml(m.type) + ' · ' + escapeHtml(m.zone) + ' · ' + (m.approved===false?"En attente":"Valide") + '</span><div class="nk-admin-actions">' +
          (m.approved===false ? adminOnlyButton("Valider","approve-media",m.id,"bi-check2-circle") : '') +
          adminOnlyButton("Supprimer","delete-media",m.id,"bi-trash3") + '</div></div>';
      }));
    }

    if ($("#adminNewslettersList").length) {
      $("#adminNewslettersList").html(renderAdminList(_d.newsletters.slice().reverse(), "Aucun abonne.", function(n) {
        return '<div class="admin-list-item"><strong>' + escapeHtml(n.nom||n.name) + '</strong><span>' + escapeHtml(n.email) + ' · ' + escapeHtml(n.theme) + '</span><div class="nk-admin-actions">' + adminOnlyButton("Supprimer","delete-newsletter",n.id,"bi-trash3") + '</div></div>';
      }));
    }

    if ($("#adminContactsList").length) {
      $("#adminContactsList").html(renderAdminList((_d.contacts||[]).slice().reverse(), "Aucun message.", function(c) {
        return '<div class="admin-list-item"><strong>' + escapeHtml(c.name) + ' · ' + escapeHtml(c.email) + '</strong><span>' + escapeHtml(c.message) + '</span><div class="nk-admin-actions">' +
          adminOnlyButton("Marquer lu","read-contact",c.id,"bi-envelope-open") +
          adminOnlyButton("Supprimer","delete-contact",c.id,"bi-trash3") + '</div></div>';
      }));
    }

    if ($("#adminEventsList").length) {
      $("#adminEventsList").html(renderAdminList(_d.events, "Aucun evenement.", function(e) {
        return '<div class="admin-list-item"><strong>' + escapeHtml(e.title) + '</strong><span>' + escapeHtml(e.place) + ' - ' + escapeHtml(e.date) + ' - ' + escapeHtml(e.seats) + ' places</span><div class="nk-admin-actions">' +
          adminOnlyButton("Supprimer","delete-event",e.id,"bi-trash3") + '</div></div>';
      }));
    }

    if ($("#adminSpeciesList").length) {
      $("#adminSpeciesList").html(renderAdminList(_d.species, "Aucune espece.", function(s) {
        return '<div class="admin-list-item"><strong>' + escapeHtml(s.name) + '</strong><span>' + escapeHtml(s.zone) + ' - ' + escapeHtml(s.difficulty) + '</span></div>';
      }));
    }

    if ($("#adminJsonPreview").length) {
      $("#adminJsonPreview").val(JSON.stringify({ members: _d.members, articles: _d.articles.length, media: _d.media.length, events: _d.events, registrations: _d.registrations.length, newsletters: _d.newsletters.length, contacts: _d.contacts.length }, null, 2));
    }
    initCinemaAnimations();
  }

  function injectAdminWorkspace() {
    if ($("#adminGate").length) return;
    var $c = $("body[data-page='admin'] .page-shell .py-5 .container").first();
    if (!$c.length) $c = $("body[data-page='admin'] .py-5 .container").first();
    $c.prepend(
      '<section id="adminGate" class="adm-panel nk-admin-gate mb-4"><div class="adm-panel-head"><div class="adm-panel-icon-wrap" style="--pi-color:#2f6a4f"><i class="bi bi-shield-lock-fill"></i></div><div><h2>Connexion administrateur</h2><p>Acces: admin@nokill.local / Admin2026!</p></div></div>' +
      '<form id="adminLoginForm" class="row g-3 align-items-end"><div class="col-md-5"><label class="form-label" for="adminEmail">Email admin</label><input id="adminEmail" class="form-control" type="email" value="admin@nokill.local"></div><div class="col-md-4"><label class="form-label" for="adminPassword">Mot de passe</label><input id="adminPassword" class="form-control" type="password" value="Admin2026!"></div><div class="col-md-3 d-grid"><button class="btn btn-success" type="submit"><i class="bi bi-unlock me-1"></i>Entrer</button></div><div id="adminLoginFeedback" class="form-feedback"></div></form>' +
      '<div class="d-flex flex-wrap gap-2 mt-3 d-none" id="adminSessionTools"><button class="btn btn-outline-danger" id="adminLogoutBtn" type="button"><i class="bi bi-box-arrow-right me-1"></i>Deconnexion admin</button></div></section>' +
      '<section class="adm-panel mb-4"><div class="adm-panel-head"><div class="adm-panel-icon-wrap" style="--pi-color:#4a8a68"><i class="bi bi-calendar-event-fill"></i></div><div><h2>Evenements</h2></div></div><div id="adminEventsList" class="adm-list"></div></section>' +
      '<section class="adm-panel mb-4"><div class="adm-panel-head"><div class="adm-panel-icon-wrap" style="--pi-color:#2f6a4f"><i class="bi bi-water"></i></div><div><h2>Especes et zones</h2></div></div><div id="adminSpeciesList" class="adm-list"></div></section>' +
      '<section class="adm-panel mb-4"><div class="adm-panel-head"><div class="adm-panel-icon-wrap" style="--pi-color:#12324a"><i class="bi bi-envelope-paper-fill"></i></div><div><h2>Messages contact</h2></div></div><div id="adminContactsList" class="adm-list"></div></section>' +
      '<section class="adm-panel mb-4"><div class="adm-panel-head"><div class="adm-panel-icon-wrap" style="--pi-color:#6b4a8a"><i class="bi bi-newspaper"></i></div><div><h2>Newsletters</h2></div></div><div id="adminNewslettersList" class="adm-list"></div></section>'
    );
  }

  function setAdminVisibility() {
    var logged = _adminAuth;
    $("#adminSessionTools").toggleClass("d-none", !logged);
    $("#adminLoginForm").toggleClass("d-none", logged);
    $(".adm-panel").not("#adminGate").toggleClass("nk-admin-locked", !logged);
  }

  async function handleAdminAction(action, id) {
    if (!_adminAuth) return;
    var res;
    if (action === "approve-article") res = await api("approve_article", "POST", { id: Number(id) });
    if (action === "approve-media") res = await api("approve_media", "POST", { id: Number(id) });
    if (action === "delete-article") res = await api("delete_article", "POST", { id: Number(id) });
    if (action === "delete-media") res = await api("delete_media", "POST", { id: Number(id) });
    if (action === "delete-registration") res = await api("delete_registration", "POST", { id: Number(id) });
    if (action === "delete-newsletter") res = await api("delete_newsletter", "POST", { id: Number(id) });
    if (action === "delete-contact") res = await api("delete_contact", "POST", { id: Number(id) });
    if (action === "delete-member") res = await api("delete_member", "POST", { id: isNaN(Number(id)) ? id : Number(id) });
    if (action === "delete-event") res = await api("delete_event", "POST", { id: Number(id) });
    if (action === "read-contact") res = await api("read_contact", "POST", { id: Number(id) });
    // reload data
    await loadAllData(); await loadAdminData();
    renderAdminPage();
    renderArticles(); renderGallery(); renderEvents(); updateCounters();
  }

  function initAdminPage() {
    if (!$("#adminMembers").length) return;
    injectAdminWorkspace();
    setAdminVisibility();

    // Admin login
    $("#adminLoginForm").off("submit").on("submit", async function(e) {
      e.preventDefault();
      var res = await api("login_admin", "POST", { email: $("#adminEmail").val().trim(), mot_de_passe: $("#adminPassword").val() });
      if (res.success) {
        _adminAuth = true;
        setFeedback("#adminLoginFeedback", res.message || "Connexion admin reussie.", "success");
        setAdminVisibility();
        await loadAllData(); await loadAdminData();
        renderAdminPage();
      } else { setFeedback("#adminLoginFeedback", res.message || "Identifiants incorrects.", "error"); }
    });

    // Admin logout
    $("#adminLogoutBtn").off("click").on("click", async function() {
      await api("logout_admin", "POST");
      _adminAuth = false;
      setAdminVisibility();
      $("#adminJsonPreview").val("");
    });

    // Admin quick form (add event)
    if ($("#adminQuickForm").length) {
      $("#adminQuickForm").off("submit").on("submit", async function(e) {
        e.preventDefault();
        if (!_adminAuth) { setFeedback("#adminQuickFeedback", "Connexion admin obligatoire.", "error"); return; }
        var type = $("#adminDataType").val();
        var title = $("#adminDataTitle").val().trim();
        var meta = $("#adminDataMeta").val().trim();
        var body = $("#adminDataBody").val().trim();
        if (title.length < 3 || body.length < 5) { setFeedback("#adminQuickFeedback", "Titre et details obligatoires.", "error"); return; }
        var res;
        if (type === "event") res = await api("add_event", "POST", { titre: title, date_event: new Date().toISOString().slice(0,10), lieu: meta || "Lieu a preciser", seats: Number(body.match(/\d+/)||[0,20])[1] || 20, description: body });
        if (res && res.success) {
          setFeedback("#adminQuickFeedback", "Donnee ajoutee en base MySQL.", "success");
          this.reset();
          await loadAllData(); await loadAdminData(); renderAdminPage(); updateCounters();
        } else if (res) { setFeedback("#adminQuickFeedback", res.message || "Erreur.", "error"); }
      });
    }

    // Admin action clicks
    $(document).off("click.nkAdminAction").on("click.nkAdminAction", "[data-admin-action]", function() {
      handleAdminAction($(this).data("admin-action"), $(this).data("id"));
    });
  }

  // ================================================================
  //  CINEMA ANIMATIONS
  // ================================================================
  function initCinemaAnimations() {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    $("body").addClass("nk-cinema-ready");
    $(".page-hero, .hero-section").each(function() {
      if (!$(this).find(".nk-cinematic-light").length) $(this).append('<span class="nk-cinematic-light"></span><span class="nk-waterline"></span>');
    });
    $(".feature-card,.content-card,.newsletter-card,.mini-dashboard,.glass-panel,.timeline-card,.species-card,.article-card,.gallery-card,.event-card,.adm-panel,.adm-kpi").addClass("nk-reveal");
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) { entry.target.classList.add("nk-revealed"); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll(".nk-reveal").forEach(function(node, i) {
      node.style.setProperty("--reveal-delay", (Math.min(i % 6, 5) * 70) + "ms");
      observer.observe(node);
    });
  }

  // ================================================================
  //  MAIN INIT — load data from MySQL, then init all pages
  // ================================================================
  $(async function() {
    includeLayout();
    initLanguageSwitcher();
    localStorage.setItem(LANGUAGE_KEY, "fr");
    applyLanguage("fr");

    // Load all data from MySQL
    await loadAllData();

    updateCounters();
    initNewsletter();
    initSpeciesPage();
    initBlogPage();
    initGalleryPage();
    initMemberPage();
    initEventsPage();
    initContactPage();
    initAdminPage();

    $(document).off("click.nkAdminAction").on("click.nkAdminAction", "[data-admin-action]", function() {
      handleAdminAction($(this).data("admin-action"), $(this).data("id"));
    });

    initCinemaAnimations();
    initNavbarScroll();
    initTimelineStagger();
    applyLanguage("fr");
  });

  // ================================================================
  //  NAVBAR SCROLL EFFECT
  // ================================================================
  function initNavbarScroll() {
    var $nav = $(".site-navbar");
    if (!$nav.length) return;
    $(window).on("scroll", function() {
      if (window.scrollY > 60) {
        $nav.addClass("navbar-scrolled");
      } else {
        $nav.removeClass("navbar-scrolled");
      }
    });
  }

  // ================================================================
  //  TIMELINE STAGGER DELAYS
  // ================================================================
  function initTimelineStagger() {
    $(".timeline-step").each(function(i) {
      this.style.setProperty("--step-delay", (i * 120) + "ms");
    });
  }

})(jQuery);
