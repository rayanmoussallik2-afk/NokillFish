<?php
// ================================================================
//  api.php — API PHP complète — No Kill Eau Douce
//  Placer à la racine du projet (même dossier que index.html)
//
//  Usage : api.php?action=NOM_ACTION  (GET ou POST selon l'action)
//  Les données POST sont envoyées en JSON (Content-Type: application/json)
//  Sauf upload média : multipart/form-data
//
//  Toutes les actions correspondent exactement aux collections
//  gérées par le JS (localStorage) pour une migration transparente.
// ================================================================

require_once __DIR__ . '/config/database.php';

// ── En-têtes globaux ──────────────────────────────────────────
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ── Session PHP ───────────────────────────────────────────────
session_name('nk_session');
session_start();

// ── Routeur ───────────────────────────────────────────────────
$action = trim($_GET['action'] ?? '');

match ($action) {

    /* ── Membres ── */
    'register_member'   => requireMethod('POST', 'registerMember'),
    'login_member'      => requireMethod('POST', 'loginMember'),
    'logout_member'     => requireMethod('POST', 'logoutMember'),
    'get_current_member'=> handleGetCurrentMember(),
    'update_profile'    => requireMethod('POST', 'updateProfile'),
    'get_members'       => requireAdmin('getMembers'),
    'delete_member'     => requireAdmin('deleteMember'),

    /* ── Articles ── */
    'get_articles'      => handleGetArticles(),
    'add_article'       => requireMethod('POST', 'addArticle'),
    'delete_article'    => requireAdmin('deleteArticle'),
    'approve_article'   => requireAdmin('approveArticle'),

    /* ── Commentaires ── */
    'add_comment'       => requireMethod('POST', 'addComment'),
    'delete_comment'    => requireMethod('POST', 'deleteComment'),

    /* ── Médias (galerie) ── */
    'get_media'         => handleGetMedia(),
    'upload_media'      => requireMethod('POST', 'uploadMedia'),
    'delete_media'      => requireAdmin('deleteMedia'),
    'approve_media'     => requireAdmin('approveMedia'),

    /* ── Événements ── */
    'get_events'        => handleGetEvents(),
    'add_event'         => requireAdmin('addEvent'),
    'delete_event'      => requireAdmin('deleteEvent'),

    /* ── Inscriptions ── */
    'add_registration'  => requireMethod('POST', 'addRegistration'),
    'get_registrations' => requireAdmin('getRegistrations'),
    'delete_registration'=> requireAdmin('deleteRegistration'),

    /* ── Newsletter ── */
    'subscribe_newsletter' => requireMethod('POST', 'subscribeNewsletter'),
    'get_newsletters'   => requireAdmin('getNewsletters'),
    'delete_newsletter' => requireAdmin('deleteNewsletter'),

    /* ── Contact ── */
    'send_contact'      => requireMethod('POST', 'sendContact'),
    'get_contacts'      => requireAdmin('getContacts'),
    'read_contact'      => requireAdmin('readContact'),
    'delete_contact'    => requireAdmin('deleteContact'),

    /* ── Admin ── */
    'login_admin'       => requireMethod('POST', 'loginAdmin'),
    'logout_admin'      => requireMethod('POST', 'logoutAdmin'),
    'get_stats'         => handleGetStats(),

    /* ── Données statiques JSON ── */
    'get_static'        => handleGetStatic(),

    default => jsonError("Action inconnue : $action", 404),
};

// ================================================================
//  HELPERS GLOBAUX
// ================================================================

function requireMethod(string $method, string $fn): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        jsonError("Méthode $method requise.", 405);
    }
    $fn();
}

function requireAdmin(string $fn): void
{
    if (empty($_SESSION['admin'])) {
        jsonError('Accès réservé à l\'administrateur.', 403);
    }
    requireMethod('POST', $fn);
}

function body(): array
{
    static $data = null;
    if ($data === null) {
        $raw  = file_get_contents('php://input');
        $data = json_decode($raw, true) ?? [];
    }
    return $data;
}

function need(array $data, array $fields): void
{
    foreach ($fields as $f) {
        if (!isset($data[$f]) || (is_string($data[$f]) && trim($data[$f]) === '')) {
            jsonError("Champ obligatoire manquant : $f");
        }
    }
}

function jsonOk(mixed $data, string $message = ''): never
{
    $resp = ['success' => true, 'data' => $data];
    if ($message !== '') {
        $resp['message'] = $message;
    }
    echo json_encode($resp, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(string $message, int $code = 400): never
{
    http_response_code($code);
    echo json_encode(
        ['success' => false, 'message' => $message],
        JSON_UNESCAPED_UNICODE
    );
    exit;
}

function validEmail(string $email): bool
{
    return (bool) filter_var($email, FILTER_VALIDATE_EMAIL);
}

// ================================================================
//  MEMBRES — inscription / connexion / profil
// ================================================================

function registerMember(): void
{
    $d = body();
    need($d, ['nom', 'email', 'mot_de_passe']);

    $nom  = trim($d['nom']);
    $mail = strtolower(trim($d['email']));
    $pass = $d['mot_de_passe'];

    if (strlen($nom)  < 3) jsonError('Le nom doit contenir au moins 3 caractères.');
    if (!validEmail($mail))  jsonError('Email invalide.');
    if (strlen($pass) < 8)  jsonError('Le mot de passe doit contenir au moins 8 caractères.');
    if (isset($d['confirmation']) && $d['confirmation'] !== $pass) {
        jsonError('La confirmation ne correspond pas.');
    }

    $pdo = getDB();
    $chk = $pdo->prepare('SELECT id FROM utilisateurs WHERE email = ?');
    $chk->execute([$mail]);
    if ($chk->fetch()) {
        jsonError('Cet email est déjà utilisé.');
    }

    $hash = password_hash($pass, PASSWORD_BCRYPT);
    $stmt = $pdo->prepare(
        'INSERT INTO utilisateurs (nom, email, mot_de_passe) VALUES (?, ?, ?)'
    );
    $stmt->execute([$nom, $mail, $hash]);
    $id = (int) $pdo->lastInsertId();

    // Connexion automatique après inscription
    $_SESSION['member'] = [
        'id'      => $id,
        'nom'     => $nom,
        'email'   => $mail,
        'joinedAt'=> date('Y-m-d'),
    ];

    jsonOk($_SESSION['member'], 'Compte créé avec succès !');
}

function loginMember(): void
{
    $d = body();
    need($d, ['email', 'mot_de_passe']);

    $mail = strtolower(trim($d['email']));
    if (!validEmail($mail)) jsonError('Email invalide.');

    $stmt = getDB()->prepare('SELECT * FROM utilisateurs WHERE email = ?');
    $stmt->execute([$mail]);
    $member = $stmt->fetch();

    if (!$member || !password_verify($d['mot_de_passe'], $member['mot_de_passe'])) {
        jsonError('Email ou mot de passe incorrect.', 401);
    }

    $_SESSION['member'] = [
        'id'      => (int) $member['id'],
        'nom'     => $member['nom'],
        'email'   => $member['email'],
        'joinedAt'=> $member['date_inscription'],
    ];

    jsonOk($_SESSION['member'], 'Connexion réussie.');
}

function logoutMember(): void
{
    unset($_SESSION['member']);
    jsonOk(null, 'Déconnexion effectuée.');
}

function handleGetCurrentMember(): void
{
    jsonOk($_SESSION['member'] ?? null);
}

function updateProfile(): void
{
    if (empty($_SESSION['member'])) {
        jsonError('Vous devez être connecté.', 401);
    }

    $d    = body();
    $pdo  = getDB();
    $id   = (int) $_SESSION['member']['id'];
    $nom  = trim($d['nom']  ?? '');
    $mail = strtolower(trim($d['email'] ?? ''));

    if (strlen($nom) < 3)   jsonError('Nom trop court (min. 3 caractères).');
    if (!validEmail($mail)) jsonError('Email invalide.');

    // Vérifier email non pris par un autre
    $chk = $pdo->prepare('SELECT id FROM utilisateurs WHERE email = ? AND id <> ?');
    $chk->execute([$mail, $id]);
    if ($chk->fetch()) {
        jsonError('Cet email est déjà utilisé par un autre membre.');
    }

    $pass = $d['mot_de_passe'] ?? '';
    if ($pass !== '') {
        if (strlen($pass) < 8) jsonError('Mot de passe : minimum 8 caractères.');
        $hash = password_hash($pass, PASSWORD_BCRYPT);
        $pdo->prepare(
            'UPDATE utilisateurs SET nom=?, email=?, mot_de_passe=? WHERE id=?'
        )->execute([$nom, $mail, $hash, $id]);
    } else {
        $pdo->prepare('UPDATE utilisateurs SET nom=?, email=? WHERE id=?')
            ->execute([$nom, $mail, $id]);
    }

    $_SESSION['member']['nom']   = $nom;
    $_SESSION['member']['email'] = $mail;

    jsonOk($_SESSION['member'], 'Profil mis à jour.');
}

function getMembers(): void
{
    $rows = getDB()->query(
        'SELECT id, nom, email, date_inscription, created_at
         FROM utilisateurs ORDER BY id DESC'
    )->fetchAll();
    jsonOk($rows);
}

function deleteMember(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('DELETE FROM utilisateurs WHERE id = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Membre supprimé.');
}

// ================================================================
//  ARTICLES — blog
// ================================================================

function handleGetArticles(): void
{
    $admin   = !empty($_SESSION['admin']);
    $memberId = $_SESSION['member']['id'] ?? null;

    $where   = $admin ? '' : 'WHERE a.approved = 1';
    $sql     = "
        SELECT a.*,
               GROUP_CONCAT(
                 JSON_OBJECT(
                   'id',           c.id_commentaire,
                   'auteur',       COALESCE(c.auteur,''),
                   'auteur_email', COALESCE(c.auteur_email,''),
                   'contenu',      c.contenu,
                   'date',         DATE_FORMAT(c.date_commentaire,'%Y-%m-%d')
                 )
                 ORDER BY c.id_commentaire
                 SEPARATOR '|||'
               ) AS comments_raw
        FROM articles a
        LEFT JOIN commentaires c ON c.id_article = a.id_article
        $where
        GROUP BY a.id_article
        ORDER BY a.id_article DESC
    ";

    $rows = getDB()->query($sql)->fetchAll();
    foreach ($rows as &$row) {
        $row['id']       = (int) $row['id_article'];
        $row['approved'] = (bool) $row['approved'];
        $row['comments'] = [];
        if (!empty($row['comments_raw'])) {
            foreach (explode('|||', $row['comments_raw']) as $raw) {
                $obj = json_decode($raw, true);
                if ($obj) {
                    $row['comments'][] = [
                        'id'          => (int)($obj['id'] ?? 0),
                        'text'        => $obj['contenu'] ?? '',
                        'author'      => $obj['auteur'] ?? '',
                        'authorEmail' => $obj['auteur_email'] ?? '',
                        'date'        => $obj['date'] ?? '',
                    ];
                }
            }
        }
        unset($row['comments_raw'], $row['id_article']);
    }
    jsonOk($rows);
}

function addArticle(): void
{
    $d = body();
    need($d, ['titre', 'contenu']);

    $titre   = trim($d['titre']);
    $contenu = trim($d['contenu']);
    $auteur  = trim($d['auteur'] ?? 'Anonyme');

    if (strlen($titre)   < 5)  jsonError('Le titre doit contenir au moins 5 caractères.');
    if (strlen($auteur)  < 3)  jsonError('Veuillez saisir un auteur valide.');
    if (strlen($contenu) < 25) jsonError('Le contenu doit dépasser 25 caractères.');

    $userId = $_SESSION['member']['id'] ?? null;
    $authorEmail = $_SESSION['member']['email'] ?? null;

    $stmt = getDB()->prepare(
        'INSERT INTO articles
           (id_user, titre, auteur, auteur_email, contenu, approved)
         VALUES (?, ?, ?, ?, ?, 0)'
    );
    $stmt->execute([$userId, $titre, $auteur, $authorEmail, $contenu]);

    jsonOk(
        ['id' => (int) getDB()->lastInsertId()],
        'Article soumis. En attente de validation par l\'administrateur.'
    );
}

function deleteArticle(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('DELETE FROM articles WHERE id_article = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Article supprimé.');
}

function approveArticle(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('UPDATE articles SET approved = 1 WHERE id_article = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Article approuvé.');
}

// ================================================================
//  COMMENTAIRES
// ================================================================

function addComment(): void
{
    $d = body();
    need($d, ['id_article', 'contenu']);

    $contenu = trim($d['contenu']);
    if (strlen($contenu) < 2) jsonError('Commentaire trop court.');

    $userId      = $_SESSION['member']['id']    ?? null;
    $auteur      = $_SESSION['member']['nom']   ?? trim($d['auteur'] ?? '');
    $auteurEmail = $_SESSION['member']['email'] ?? null;

    $pdo  = getDB();
    // Vérifier que l'article existe
    $chk  = $pdo->prepare('SELECT id_article FROM articles WHERE id_article = ?');
    $chk->execute([(int) $d['id_article']]);
    if (!$chk->fetch()) jsonError('Article introuvable.', 404);

    $stmt = $pdo->prepare(
        'INSERT INTO commentaires
           (id_article, id_user, auteur, auteur_email, contenu)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        (int) $d['id_article'],
        $userId,
        $auteur ?: null,
        $auteurEmail,
        $contenu,
    ]);

    jsonOk(
        ['id' => (int) $pdo->lastInsertId()],
        'Commentaire publié.'
    );
}

function deleteComment(): void
{
    $d = body();
    need($d, ['id']);

    $pdo     = getDB();
    $isAdmin = !empty($_SESSION['admin']);
    $userId  = $_SESSION['member']['id'] ?? null;

    if (!$isAdmin && !$userId) {
        jsonError('Vous devez être connecté pour supprimer un commentaire.', 401);
    }

    if ($isAdmin) {
        $pdo->prepare('DELETE FROM commentaires WHERE id_commentaire = ?')
            ->execute([(int) $d['id']]);
    } else {
        // Un membre ne peut supprimer que ses propres commentaires
        $pdo->prepare(
            'DELETE FROM commentaires WHERE id_commentaire = ? AND id_user = ?'
        )->execute([(int) $d['id'], $userId]);
    }

    jsonOk(null, 'Commentaire supprimé.');
}

// ================================================================
//  MÉDIAS — galerie
// ================================================================

function handleGetMedia(): void
{
    $admin  = !empty($_SESSION['admin']);
    $type   = $_GET['type'] ?? 'all';

    $where  = $admin ? '' : 'WHERE approved = 1';
    $params = [];
    if ($type !== 'all') {
        $where  = $admin ? 'WHERE type_media = ?' : 'WHERE approved = 1 AND type_media = ?';
        $params = [$type];
    }

    $stmt = getDB()->prepare(
        "SELECT id_media AS id, titre, auteur, auteur_email,
                url_media, type_media AS type, zone, approved, date_upload
         FROM media $where ORDER BY id_media DESC"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['id']       = (int) $row['id'];
        $row['approved'] = (bool) $row['approved'];
    }
    jsonOk($rows);
}

function uploadMedia(): void
{
    // Champs texte (multipart/form-data)
    $titre  = trim($_POST['titre']  ?? '');
    $auteur = trim($_POST['auteur'] ?? '');
    $type   = trim($_POST['type']   ?? '');
    $zone   = trim($_POST['zone']   ?? '');

    if (strlen($titre)  < 2) jsonError('Le titre est obligatoire.');
    if (strlen($auteur) < 2) jsonError('Le nom d\'auteur est obligatoire.');
    if (!in_array($type, ['photo','video'])) jsonError('Type invalide (photo ou video).');

    $userId      = $_SESSION['member']['id']    ?? null;
    $auteurEmail = $_SESSION['member']['email'] ?? null;

    // Gestion upload fichier
    $urlMedia = null;
    if (!empty($_FILES['fichier']['tmp_name'])) {
        $uploadDir = __DIR__ . '/uploads/media/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $ext      = strtolower(pathinfo($_FILES['fichier']['name'], PATHINFO_EXTENSION));
        $allowed  = ['jpg','jpeg','png','gif','mp4','webm'];
        if (!in_array($ext, $allowed)) {
            jsonError('Extension non autorisée. Formats acceptés : ' . implode(', ', $allowed));
        }

        $maxBytes = 10 * 1024 * 1024; // 10 Mo
        if ($_FILES['fichier']['size'] > $maxBytes) {
            jsonError('Fichier trop lourd. Maximum 10 Mo.');
        }

        $filename = uniqid('media_', true) . '.' . $ext;
        if (!move_uploaded_file($_FILES['fichier']['tmp_name'], $uploadDir . $filename)) {
            jsonError('Échec de l\'upload. Vérifiez les permissions du dossier uploads/media/.');
        }
        $urlMedia = 'uploads/media/' . $filename;
    }

    $stmt = getDB()->prepare(
        'INSERT INTO media
           (id_user, titre, auteur, auteur_email, url_media, type_media, zone, approved)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)'
    );
    $stmt->execute([$userId, $titre, $auteur, $auteurEmail, $urlMedia, $type, $zone]);

    jsonOk(
        ['id' => (int) getDB()->lastInsertId(), 'url' => $urlMedia],
        'Média soumis. En attente de validation par l\'administrateur.'
    );
}

function deleteMedia(): void
{
    $d = body();
    need($d, ['id']);
    $pdo  = getDB();

    // Supprimer le fichier physique si existant
    $row = $pdo->prepare('SELECT url_media FROM media WHERE id_media = ?');
    $row->execute([(int) $d['id']]);
    $media = $row->fetch();
    if ($media && $media['url_media'] && file_exists(__DIR__ . '/' . $media['url_media'])) {
        unlink(__DIR__ . '/' . $media['url_media']);
    }

    $pdo->prepare('DELETE FROM media WHERE id_media = ?')
        ->execute([(int) $d['id']]);
    jsonOk(null, 'Média supprimé.');
}

function approveMedia(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('UPDATE media SET approved = 1 WHERE id_media = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Média approuvé.');
}

// ================================================================
//  ÉVÉNEMENTS
// ================================================================

function handleGetEvents(): void
{
    $rows = getDB()->query(
        'SELECT id_event AS id, titre, description,
                DATE_FORMAT(date_event,\'%Y-%m-%d\') AS date,
                lieu AS place, seats
         FROM evenements ORDER BY date_event ASC'
    )->fetchAll();
    foreach ($rows as &$row) {
        $row['id']    = (int) $row['id'];
        $row['seats'] = (int) $row['seats'];
    }
    jsonOk($rows);
}

function addEvent(): void
{
    $d = body();
    need($d, ['titre', 'date_event', 'lieu']);

    $titre = trim($d['titre']);
    $lieu  = trim($d['lieu']);
    $date  = trim($d['date_event']);
    $seats = (int)($d['seats'] ?? 20);
    $desc  = trim($d['description'] ?? '');

    if (strlen($titre) < 3) jsonError('Titre trop court.');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) jsonError('Date invalide (format YYYY-MM-DD).');

    $stmt = getDB()->prepare(
        'INSERT INTO evenements (titre, description, date_event, lieu, seats)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$titre, $desc ?: null, $date, $lieu, $seats]);

    jsonOk(['id' => (int) getDB()->lastInsertId()], 'Événement créé.');
}

function deleteEvent(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('DELETE FROM evenements WHERE id_event = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Événement supprimé.');
}

// ================================================================
//  INSCRIPTIONS AUX ÉVÉNEMENTS
// ================================================================

function addRegistration(): void
{
    $d = body();
    need($d, ['id_event', 'nom', 'email']);

    $mail = strtolower(trim($d['email']));
    $nom  = trim($d['nom']);

    if (!validEmail($mail)) jsonError('Email invalide.');
    if (strlen($nom) < 3)   jsonError('Nom trop court.');

    $pdo = getDB();

    // Vérifier que l'événement existe et a des places
    $ev = $pdo->prepare('SELECT seats FROM evenements WHERE id_event = ?');
    $ev->execute([(int) $d['id_event']]);
    $event = $ev->fetch();
    if (!$event) jsonError('Événement introuvable.', 404);

    $taken = $pdo->prepare('SELECT COUNT(*) FROM inscriptions WHERE id_event = ?');
    $taken->execute([(int) $d['id_event']]);
    if ((int) $taken->fetchColumn() >= (int) $event['seats']) {
        jsonError('Cet événement est complet. Aucune place disponible.');
    }

    $userId = $_SESSION['member']['id'] ?? null;

    try {
        $stmt = $pdo->prepare(
            'INSERT INTO inscriptions (id_user, id_event, nom, email)
             VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([$userId, (int) $d['id_event'], $nom, $mail]);
        jsonOk(
            ['id' => (int) $pdo->lastInsertId()],
            'Inscription enregistrée avec succès !'
        );
    } catch (PDOException) {
        jsonError('Vous êtes déjà inscrit(e) à cet événement.');
    }
}

function getRegistrations(): void
{
    $rows = getDB()->query(
        'SELECT i.id_inscription AS id, i.nom, i.email,
                i.date_inscription, e.titre AS event_title
         FROM inscriptions i
         JOIN evenements e ON e.id_event = i.id_event
         ORDER BY i.date_inscription DESC'
    )->fetchAll();
    foreach ($rows as &$r) {
        $r['id'] = (int) $r['id'];
    }
    jsonOk($rows);
}

function deleteRegistration(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('DELETE FROM inscriptions WHERE id_inscription = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Inscription supprimée.');
}

// ================================================================
//  NEWSLETTER
// ================================================================

function subscribeNewsletter(): void
{
    $d = body();
    need($d, ['nom', 'email', 'theme']);

    $nom   = trim($d['nom']);
    $mail  = strtolower(trim($d['email']));
    $theme = $d['theme'];

    if (strlen($nom) < 3) jsonError('Le nom doit contenir au moins 3 caractères.');
    if (!validEmail($mail)) jsonError('Email invalide.');
    if (!in_array($theme, ['articles','evenements','especes'])) {
        jsonError('Thème invalide.');
    }

    try {
        getDB()->prepare(
            'INSERT INTO newsletters (nom, email, theme) VALUES (?, ?, ?)'
        )->execute([$nom, $mail, $theme]);
        jsonOk(null, "Merci $nom, votre abonnement est enregistré !");
    } catch (PDOException) {
        jsonError('Cet email est déjà abonné à la newsletter.');
    }
}

function getNewsletters(): void
{
    $rows = getDB()->query(
        'SELECT id, nom, email, theme, date_abonnement FROM newsletters ORDER BY id DESC'
    )->fetchAll();
    jsonOk($rows);
}

function deleteNewsletter(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('DELETE FROM newsletters WHERE id = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Abonné supprimé.');
}

// ================================================================
//  CONTACT
// ================================================================

function sendContact(): void
{
    $d = body();
    need($d, ['nom', 'email', 'message']);

    $nom     = trim($d['nom']);
    $mail    = strtolower(trim($d['email']));
    $message = trim($d['message']);

    if (strlen($nom)     < 3)  jsonError('Nom trop court (min. 3 caractères).');
    if (!validEmail($mail))    jsonError('Email invalide.');
    if (strlen($message) < 10) jsonError('Le message doit contenir au moins 10 caractères.');

    getDB()->prepare(
        'INSERT INTO contacts (nom, email, message) VALUES (?, ?, ?)'
    )->execute([$nom, $mail, $message]);

    jsonOk(null, 'Votre message a été envoyé avec succès !');
}

function getContacts(): void
{
    $rows = getDB()->query(
        'SELECT id, nom, email, message, is_read, sent_at
         FROM contacts ORDER BY sent_at DESC'
    )->fetchAll();
    foreach ($rows as &$r) {
        $r['id']      = (int) $r['id'];
        $r['is_read'] = (bool) $r['is_read'];
    }
    jsonOk($rows);
}

function readContact(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('UPDATE contacts SET is_read = 1 WHERE id = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Marqué comme lu.');
}

function deleteContact(): void
{
    $d = body();
    need($d, ['id']);
    getDB()->prepare('DELETE FROM contacts WHERE id = ?')
           ->execute([(int) $d['id']]);
    jsonOk(null, 'Message supprimé.');
}

// ================================================================
//  ADMIN — authentification
// ================================================================

function loginAdmin(): void
{
    $d = body();
    need($d, ['email', 'mot_de_passe']);

    $mail = strtolower(trim($d['email']));
    $stmt = getDB()->prepare('SELECT * FROM admin WHERE email = ?');
    $stmt->execute([$mail]);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($d['mot_de_passe'], $admin['password_hash'])) {
        jsonError('Identifiants administrateur incorrects.', 401);
    }

    $_SESSION['admin'] = [
        'id'    => (int) $admin['id'],
        'email' => $admin['email'],
        'role'  => $admin['role'],
    ];

    jsonOk($_SESSION['admin'], 'Connexion administrateur réussie.');
}

function logoutAdmin(): void
{
    unset($_SESSION['admin']);
    jsonOk(null, 'Déconnexion admin effectuée.');
}

// ================================================================
//  STATISTIQUES — KPI tableau de bord admin + compteurs accueil
// ================================================================

function handleGetStats(): void
{
    $pdo = getDB();
    jsonOk([
        'membres'      => (int) $pdo->query('SELECT COUNT(*) FROM utilisateurs')->fetchColumn(),
        'articles'     => (int) $pdo->query('SELECT COUNT(*) FROM articles WHERE approved = 1')->fetchColumn(),
        'media'        => (int) $pdo->query('SELECT COUNT(*) FROM media    WHERE approved = 1')->fetchColumn(),
        'evenements'   => (int) $pdo->query('SELECT COUNT(*) FROM evenements')->fetchColumn(),
        'inscriptions' => (int) $pdo->query('SELECT COUNT(*) FROM inscriptions')->fetchColumn(),
        'newsletters'  => (int) $pdo->query('SELECT COUNT(*) FROM newsletters')->fetchColumn(),
        'contacts'     => (int) $pdo->query('SELECT COUNT(*) FROM contacts WHERE is_read = 0')->fetchColumn(),
    ]);
}

// ================================================================
//  DONNÉES STATIQUES JSON (espèces, zones, FAQ, paramètres)
// ================================================================

function handleGetStatic(): void
{
    $file  = __DIR__ . '/static-data.json';
    $key   = $_GET['key'] ?? '';
    $data  = json_decode(file_get_contents($file), true);

    if ($key !== '' && isset($data[$key])) {
        jsonOk($data[$key]);
    }
    jsonOk($data);
}
