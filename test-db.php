<?php
// ================================================================
//  test-db.php — Test de connexion base de données
//  No Kill Eau Douce
//  Placer à la racine du projet et accéder via :
//  http://localhost/projet-no-kill/test-db.php
// ================================================================

error_reporting(E_ALL);
ini_set('display_errors', 1);

// Configuration visuelle
$styles = "
<style>
    body {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        max-width: 900px;
        margin: 40px auto;
        padding: 20px;
        background: #f5f5f5;
        color: #333;
    }
    h1 {
        color: #2c3e50;
        border-bottom: 3px solid #3498db;
        padding-bottom: 10px;
    }
    h2 {
        color: #34495e;
        margin-top: 30px;
    }
    .test-box {
        background: white;
        border-radius: 8px;
        padding: 20px;
        margin: 15px 0;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .success {
        border-left: 5px solid #27ae60;
        background: #e8f8f0;
    }
    .error {
        border-left: 5px solid #e74c3c;
        background: #fdf0ef;
    }
    .warning {
        border-left: 5px solid #f39c12;
        background: #fef9e7;
    }
    .info {
        border-left: 5px solid #3498db;
        background: #ebf5fb;
    }
    .status {
        font-weight: bold;
        font-size: 1.1em;
        margin-bottom: 10px;
    }
    .status.ok { color: #27ae60; }
    .status.fail { color: #e74c3c; }
    .code {
        background: #2c3e50;
        color: #ecf0f1;
        padding: 15px;
        border-radius: 5px;
        font-family: 'Courier New', monospace;
        overflow-x: auto;
        margin: 10px 0;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        margin: 10px 0;
    }
    th, td {
        padding: 10px;
        text-align: left;
        border-bottom: 1px solid #ddd;
    }
    th {
        background: #3498db;
        color: white;
    }
    tr:hover {
        background: #f5f5f5;
    }
    .badge {
        display: inline-block;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 0.85em;
        font-weight: bold;
    }
    .badge-ok { background: #27ae60; color: white; }
    .badge-error { background: #e74c3c; color: white; }
    .badge-warn { background: #f39c12; color: white; }
</style>
";

echo "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>Test Base de Données - No Kill</title>$styles</head><body>";

echo "<h1>🔍 Test de Connexion Base de Données</h1>";
echo "<p><strong>Projet:</strong> No Kill Eau Douce | <strong>Date:</strong> " . date('Y-m-d H:i:s') . "</p>";

// ================================================================
// TEST 1: Vérification des extensions PHP
// ================================================================
echo "<h2>1️⃣ Extensions PHP Requises</h2>";

$extensions = ['pdo', 'pdo_mysql', 'mysql', 'json', 'session'];
$extOk = true;

echo "<div class='test-box'>";
echo "<table><tr><th>Extension</th><th>Statut</th><th>Détails</th></tr>";

foreach ($extensions as $ext) {
    $loaded = extension_loaded($ext);
    if (!$loaded && in_array($ext, ['pdo', 'pdo_mysql'])) {
        $extOk = false;
    }
    
    $status = $loaded ? "<span class='badge badge-ok'>✓ Installée</span>" : "<span class='badge badge-error'>✗ Manquante</span>";
    $details = $loaded ? "Version: " . phpversion() : "Cette extension est requise pour la connexion MySQL";
    
    echo "<tr><td><strong>$ext</strong></td><td>$status</td><td>$details</td></tr>";
}

echo "</table>";

if ($extOk) {
    echo "<div class='status ok'>✓ Toutes les extensions critiques sont installées</div>";
} else {
    echo "<div class='status fail'>✗ Extensions critiques manquantes! Modifiez php.ini pour activer PDO et pdo_mysql</div>";
}
echo "</div>";

// ================================================================
// TEST 2: Chargement de la configuration
// ================================================================
echo "<h2>2️⃣ Configuration de la Base de Données</h2>";

$configFile = __DIR__ . '/config/database.php';

if (!file_exists($configFile)) {
    echo "<div class='test-box error'>";
    echo "<div class='status fail'>✗ Fichier config/database.php introuvable!</div>";
    echo "<p>Chemin attendu: <code>$configFile</code></p>";
    echo "</div>";
    exit;
}

require_once $configFile;

echo "<div class='test-box info'>";
echo "<table>";
echo "<tr><th>Paramètre</th><th>Valeur</th></tr>";
echo "<tr><td>DB_HOST</td><td><code>" . DB_HOST . "</code></td></tr>";
echo "<tr><td>DB_NAME</td><td><code>" . DB_NAME . "</code></td></tr>";
echo "<tr><td>DB_USER</td><td><code>" . DB_USER . "</code></td></tr>";
echo "<tr><td>DB_PASS</td><td><code>" . (DB_PASS === '' ? '(vide)' : '***') . "</code></td></tr>";
echo "<tr><td>DB_CHARSET</td><td><code>" . DB_CHARSET . "</code></td></tr>";
echo "</table>";
echo "</div>";

// ================================================================
// TEST 3: Connexion PDO
// ================================================================
echo "<h2>3️⃣ Tentative de Connexion PDO</h2>";

try {
    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=%s',
        DB_HOST, DB_NAME, DB_CHARSET
    );
    
    echo "<div class='test-box'>";
    echo "<p><strong>DSN:</strong> <code>$dsn</code></p>";
    echo "<p><strong>Utilisateur:</strong> <code>" . DB_USER . "</code></p>";
    echo "<p>Tentative de connexion...</p>";
    
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    
    echo "<div class='success'>";
    echo "<div class='status ok'>✓ Connexion réussie!</div>";
    echo "<p>La connexion à la base de données fonctionne correctement.</p>";
    echo "</div>";
    echo "</div>";
    
    // ================================================================
    // TEST 4: Informations MySQL
    // ================================================================
    echo "<h2>4️⃣ Informations du Serveur MySQL</h2>";
    
    echo "<div class='test-box info'>";
    echo "<table>";
    
    $version = $pdo->getAttribute(PDO::ATTR_SERVER_VERSION);
    echo "<tr><td>Version MySQL</td><td><code>$version</code></td></tr>";
    
    $serverInfo = $pdo->query('SELECT VERSION() as ver, @@max_connections as max_conn, @@datadir as data_dir')->fetch();
    echo "<tr><td>Version Complète</td><td><code>{$serverInfo['ver']}</code></td></tr>";
    echo "<tr><td>Connexions Max</td><td><code>{$serverInfo['max_conn']}</code></td></tr>";
    echo "<tr><td>Répertoire Données</td><td><code>{$serverInfo['data_dir']}</code></td></tr>";
    
    echo "</table>";
    echo "</div>";
    
    // ================================================================
    // TEST 5: Vérification de la base de données
    // ================================================================
    echo "<h2>5️⃣ Vérification de la Base de Données</h2>";
    
    $dbExists = $pdo->query("SHOW DATABASES LIKE '" . DB_NAME . "'")->rowCount() > 0;
    
    if ($dbExists) {
        echo "<div class='test-box success'>";
        echo "<div class='status ok'>✓ Base de données '" . DB_NAME . "' existe</div>";
        echo "</div>";
        
        // Vérifier les tables
        echo "<h2>6️⃣ Tables dans la Base de Données</h2>";
        
        $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
        
        if (count($tables) > 0) {
            echo "<div class='test-box info'>";
            echo "<p><strong>" . count($tables) . " table(s) trouvée(s):</strong></p>";
            echo "<table><tr><th>#</th><th>Table</th><th>Nombre de lignes</th></tr>";
            
            $expectedTables = [
                'admin', 'utilisateurs', 'especes', 'zones', 'espece_zone',
                'articles', 'commentaires', 'media', 'evenements', 
                'inscriptions', 'newsletters', 'contacts'
            ];
            
            foreach ($tables as $i => $table) {
                $count = $pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
                $isExpected = in_array($table, $expectedTables) ? "✓" : "?";
                echo "<tr><td>$isExpected</td><td><strong>$table</strong></td><td>$count ligne(s)</td></tr>";
            }
            
            echo "</table>";
            
            // Vérifier les tables manquantes
            $missingTables = array_diff($expectedTables, $tables);
            if (count($missingTables) > 0) {
                echo "<div class='warning' style='margin-top: 15px;'>";
                echo "<strong>⚠ Tables attendues mais manquantes:</strong><br>";
                echo implode(', ', $missingTables);
                echo "<br><br><strong>Solution:</strong> Exécutez le fichier no_kill_database.sql dans phpMyAdmin ou via la commande MySQL";
                echo "</div>";
            } else {
                echo "<div class='success' style='margin-top: 15px;'>";
                echo "<strong>✓ Toutes les tables attendues sont présentes!</strong>";
                echo "</div>";
            }
            
            echo "</div>";
        } else {
            echo "<div class='test-box warning'>";
            echo "<div class='status fail'>✗ Aucune table trouvée!</div>";
            echo "<p>La base de données est vide. Vous devez exécuter le fichier SQL.</p>";
            echo "<div class='code'>";
            echo "# Via phpMyAdmin:<br>";
            echo "1. Importez: no_kill_database.sql<br><br>";
            echo "# Via ligne de commande:<br>";
            echo "mysql -u root -p < no_kill_database.sql";
            echo "</div>";
            echo "</div>";
        }
        
        // ================================================================
        // TEST 6: Test de requête simple
        // ================================================================
        echo "<h2>7️⃣ Test de Requête Simple</h2>";
        
        echo "<div class='test-box'>";
        echo "<p><strong>Requête:</strong> <code>SELECT 1 + 1 AS resultat</code></p>";
        
        $stmt = $pdo->query('SELECT 1 + 1 AS resultat');
        $result = $stmt->fetch();
        
        if ($result['resultat'] == 2) {
            echo "<div class='success'>";
            echo "<div class='status ok'>✓ Requête exécutée avec succès</div>";
            echo "<p>Résultat: <code>" . $result['resultat'] . "</code></p>";
            echo "</div>";
        } else {
            echo "<div class='error'>";
            echo "<div class='status fail'>✗ Résultat inattendu</div>";
            echo "</div>";
        }
        echo "</div>";
        
        // ================================================================
        // TEST 7: Vérification des données de démonstration
        // ================================================================
        echo "<h2>8️⃣ Données de Démonstration</h2>";
        
        echo "<div class='test-box'>";
        
        // Vérifier admin
        $adminCount = $pdo->query("SELECT COUNT(*) FROM admin")->fetchColumn();
        echo "<p><strong>Comptes admin:</strong> $adminCount ";
        if ($adminCount > 0) {
            echo "<span class='badge badge-ok'>✓</span>";
            $admin = $pdo->query("SELECT email, role FROM admin LIMIT 1")->fetch();
            echo " - Email: <code>{$admin['email']}</code>, Rôle: <code>{$admin['role']}</code>";
            
            // Vérifier si le hash est valide
            if (strpos($admin['password_hash'], 'exampleHash') !== false) {
                echo "<br><span class='badge badge-warn'>⚠ ATTENTION: Hash de mot de passe invalide (placeholder)</span>";
                echo "<br><strong>Solution:</strong> Générez un hash valide avec PHP:";
                echo "<div class='code'>echo password_hash('Admin2026!', PASSWORD_BCRYPT);</div>";
            }
        } else {
            echo "<span class='badge badge-error'>✗</span>";
        }
        echo "</p>";
        
        // Vérifier utilisateurs
        $userCount = $pdo->query("SELECT COUNT(*) FROM utilisateurs")->fetchColumn();
        echo "<p><strong>Utilisateurs:</strong> $userCount ";
        echo $userCount > 0 ? "<span class='badge badge-ok'>✓</span>" : "<span class='badge badge-warn'>⚠</span>";
        echo "</p>";
        
        // Vérifier articles
        $articleCount = $pdo->query("SELECT COUNT(*) FROM articles")->fetchColumn();
        echo "<p><strong>Articles:</strong> $articleCount ";
        echo $articleCount > 0 ? "<span class='badge badge-ok'>✓</span>" : "<span class='badge badge-warn'>⚠</span>";
        echo "</p>";
        
        echo "</div>";
        
        // ================================================================
        // TEST 8: Vérification des permissions
        // ================================================================
        echo "<h2>9️⃣ Permissions & Écriture</h2>";
        
        echo "<div class='test-box'>";
        
        // Tester création de dossier uploads
        $uploadDir = __DIR__ . '/uploads/media';
        if (!is_dir($uploadDir)) {
            if (@mkdir($uploadDir, 0755, true)) {
                echo "<div class='success'>";
                echo "<div class='status ok'>✓ Dossier uploads/media/ créé avec succès</div>";
                echo "<p>Chemin: <code>$uploadDir</code></p>";
                echo "</div>";
            } else {
                echo "<div class='error'>";
                echo "<div class='status fail'>✗ Impossible de créer le dossier uploads/media/</div>";
                echo "<p><strong>Solution:</strong> Créez le dossier manuellement et donnez les permissions d'écriture</p>";
                echo "<div class='code'>mkdir -p uploads/media<br>chmod 755 uploads/media</div>";
                echo "</div>";
            }
        } else {
            echo "<div class='success'>";
            echo "<div class='status ok'>✓ Dossier uploads/media/ existe déjà</div>";
            echo "<p>Chemin: <code>$uploadDir</code></p>";
            $writable = is_writable($uploadDir) ? "Oui ✓" : "Non ✗";
            echo "<p>Inscriptible: <code>$writable</code></p>";
            echo "</div>";
        }
        
        echo "</div>";
        
    } else {
        echo "<div class='test-box error'>";
        echo "<div class='status fail'>✗ Base de données '" . DB_NAME . "' n'existe pas!</div>";
        echo "<p><strong>Solution:</strong> Créez la base de données en exécutant le fichier SQL</p>";
        echo "<div class='code'>";
        echo "# Option 1: Via phpMyAdmin<br>";
        echo "1. Ouvrez phpMyAdmin: http://localhost/phpmyadmin<br>";
        echo "2. Cliquez sur 'Importer'<br>";
        echo "3. Sélectionnez: no_kill_database.sql<br>";
        echo "4. Cliquez sur 'Exécuter'<br><br>";
        echo "# Option 2: Via ligne de commande MySQL<br>";
        echo "mysql -u " . DB_USER . " -p < no_kill_database.sql";
        echo "</div>";
        echo "</div>";
    }
    
    // Fermer la connexion
    $pdo = null;
    
} catch (PDOException $e) {
    echo "<div class='test-box error'>";
    echo "<div class='status fail'>✗ Échec de la connexion!</div>";
    echo "<p><strong>Erreur:</strong> " . htmlspecialchars($e->getMessage()) . "</p>";
    echo "<p><strong>Code d'erreur:</strong> " . $e->getCode() . "</p>";
    echo "</div>";
    
    echo "<h2>🔧 Solutions Possibles</h2>";
    echo "<div class='test-box warning'>";
    echo "<ol>";
    echo "<li><strong>Vérifiez que MySQL/MariaDB est démarré:</strong>";
    echo "<ul>";
    echo "<li>XAMPP: Ouvrez le panneau de contrôle et démarrez MySQL</li>";
    echo "<li>WAMP: Cliquez sur l'icône WAMP et vérifiez que MySQL est vert</li>";
    echo "<li>Windows Service: services.msc → MySQL → Démarrer</li>";
    echo "</ul>";
    echo "</li>";
    
    echo "<li><strong>Vérifiez les identifiants dans config/database.php:</strong>";
    echo "<div class='code'>";
    echo "DB_HOST = '" . DB_HOST . "' (généralement 'localhost')<br>";
    echo "DB_NAME = '" . DB_NAME . "' (doit être créé)<br>";
    echo "DB_USER = '" . DB_USER . "' (généralement 'root')<br>";
    echo "DB_PASS = '" . (DB_PASS === '' ? '(vide)' : '***') . "'";
    echo "</div>";
    echo "</li>";
    
    echo "<li><strong>Testez la connexion manuellement:</strong>";
    echo "<div class='code'>";
    echo "mysql -u " . DB_USER . " -p<br>";
    echo "mysql> SHOW DATABASES;<br>";
    echo "mysql> USE " . DB_NAME . ";";
    echo "</div>";
    echo "</li>";
    
    echo "<li><strong>Si vous utilisez un port non standard:</strong>";
    echo "<div class='code'>";
    echo "define('DB_HOST', 'localhost:3307'); // Changez 3307 par votre port";
    echo "</div>";
    echo "</li>";
    
    echo "</ol>";
    echo "</div>";
}

// ================================================================
// RÉSUMÉ FINAL
// ================================================================
echo "<h2>📋 Résumé</h2>";
echo "<div class='test-box info'>";
echo "<p><strong>Prochaines étapes:</strong></p>";
echo "<ol>";
echo "<li>Si la connexion échoue → Vérifiez que MySQL est démarré et les identifiants</li>";
echo "<li>Si la base n'existe pas → Exécutez no_kill_database.sql</li>";
echo "<li>Si les tables manquent → Importez le fichier SQL complet</li>";
echo "<li>Si les hashes sont invalides → Générez de nouveaux mots de passe avec password_hash()</li>";
echo "<li>Si le dossier uploads n'existe pas → Créez-le avec les bonnes permissions</li>";
echo "</ol>";
echo "<p><strong>Une fois tous les tests au vert, votre API sera fonctionnelle!</strong></p>";
echo "</div>";

echo "</body></html>";
?>
