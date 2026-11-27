-- 3 PUBLISHED quizzes (visible to students) and 1 DRAFT (for the review demo).
INSERT INTO quizzes (id, user_id, document_id, title, status, difficulty, created_at) OVERRIDING SYSTEM VALUE
VALUES
(901, 901, 901, 'Introduction aux microservices', 'PUBLISHED', 'MEDIUM', localtimestamp - interval '15 days'),
(902, 901, 902, 'Bases de données relationnelles', 'PUBLISHED', 'EASY',   localtimestamp - interval '14 days'),
(903, 902, 903, 'Réseaux et protocoles',           'PUBLISHED', 'MEDIUM', localtimestamp - interval '13 days'),
(904, 901, 901, 'Spring Boot : les bases',         'DRAFT',     'MEDIUM', localtimestamp - interval '1 day')
ON CONFLICT DO NOTHING;

-- Questions go into a temporary table first (options as an array),
-- then are split into the two real tables.
CREATE TEMP TABLE new_q (id bigint, quiz_id bigint, text text, options text[],
                         correct_index int, explanation text);

INSERT INTO new_q VALUES
-- Quiz 901: microservices
(9001, 901, $$Qu'est-ce qu'un microservice ?$$,
 ARRAY[$$Une application unique et monolithique$$, $$Un petit service autonome avec une responsabilité précise$$, $$Une base de données partagée$$, $$Un composant d'interface graphique$$],
 1, $$Un microservice est un service autonome centré sur une responsabilité précise.$$),
(9002, 901, $$Quel est le rôle de l'API Gateway ?$$,
 ARRAY[$$Stocker les données$$, $$Servir de point d'entrée unique et router les requêtes$$, $$Générer le code des services$$, $$Compiler les services$$],
 1, $$La gateway reçoit toutes les requêtes et les redirige vers le bon service.$$),
(9003, 901, $$Pourquoi chaque microservice a-t-il sa propre base de données ?$$,
 ARRAY[$$Pour ralentir les requêtes$$, $$Pour réduire l'espace disque$$, $$Pour garder les services indépendants$$, $$Parce que SQL l'impose$$],
 2, $$Des données séparées permettent de faire évoluer chaque service indépendamment.$$),
(9004, 901, $$À quoi sert un serveur de découverte comme Eureka ?$$,
 ARRAY[$$À chiffrer les mots de passe$$, $$À permettre aux services de se trouver par leur nom$$, $$À sauvegarder la base de données$$, $$À tester l'interface$$],
 1, $$Les services s'enregistrent dans Eureka et s'y retrouvent par leur nom.$$),
(9005, 901, $$Quel protocole binaire est souvent utilisé entre services internes pour sa rapidité ?$$,
 ARRAY[$$SMTP$$, $$FTP$$, $$gRPC$$, $$HTML$$],
 2, $$gRPC utilise un format binaire compact, plus rapide que JSON.$$),

-- Quiz 902: bases de données
(9006, 902, $$Qu'est-ce qu'une clé primaire ?$$,
 ARRAY[$$Une colonne qui identifie de façon unique chaque ligne$$, $$Un mot de passe de la base$$, $$Une copie de la table$$, $$Un type d'index inutile$$],
 0, $$La clé primaire garantit l'unicité de chaque ligne.$$),
(9007, 902, $$Quelle commande SQL permet de lire des données ?$$,
 ARRAY[$$INSERT$$, $$DELETE$$, $$SELECT$$, $$DROP$$],
 2, $$SELECT interroge la base sans la modifier.$$),
(9008, 902, $$Quel est le rôle d'une clé étrangère ?$$,
 ARRAY[$$Chiffrer une colonne$$, $$Relier une table à une autre$$, $$Trier les résultats$$, $$Supprimer les doublons$$],
 1, $$La clé étrangère référence la clé primaire d'une autre table.$$),
(9009, 902, $$Quelle clause filtre les lignes selon une condition ?$$,
 ARRAY[$$ORDER BY$$, $$GROUP BY$$, $$WHERE$$, $$LIMIT$$],
 2, $$WHERE garde uniquement les lignes qui respectent la condition.$$),
(9010, 902, $$Que garantit l'atomicité d'une transaction ?$$,
 ARRAY[$$Que tout est exécuté ou rien du tout$$, $$Que la base est rapide$$, $$Que les données sont chiffrées$$, $$Que les tables sont triées$$],
 0, $$Une transaction atomique est exécutée entièrement ou annulée.$$),

-- Quiz 903: réseaux
(9011, 903, $$Quel port est utilisé par défaut par HTTPS ?$$,
 ARRAY[$$80$$, $$21$$, $$443$$, $$25$$],
 2, $$HTTPS écoute par défaut sur le port 443.$$),
(9012, 903, $$Que fait le protocole DNS ?$$,
 ARRAY[$$Il traduit un nom de domaine en adresse IP$$, $$Il chiffre les messages$$, $$Il attribue des adresses MAC$$, $$Il compresse les pages$$],
 0, $$Le DNS est l'annuaire qui associe un nom de domaine à une adresse IP.$$),
(9013, 903, $$Quelle couche du modèle OSI gère le routage des paquets ?$$,
 ARRAY[$$Physique$$, $$Réseau$$, $$Application$$, $$Session$$],
 1, $$La couche réseau utilise les adresses IP pour acheminer les paquets.$$),
(9014, 903, $$Quelle est la différence principale entre TCP et UDP ?$$,
 ARRAY[$$UDP est fiable et TCP non$$, $$TCP garantit la livraison, UDP non$$, $$Ils sont identiques$$, $$UDP chiffre les données$$],
 1, $$TCP assure une livraison ordonnée ; UDP est plus rapide mais sans garantie.$$),
(9015, 903, $$Que signifie le code HTTP 404 ?$$,
 ARRAY[$$Erreur du serveur$$, $$Accès refusé$$, $$Ressource introuvable$$, $$Requête réussie$$],
 2, $$404 indique que la ressource demandée n'existe pas.$$),

-- Quiz 904 (DRAFT): Spring Boot
(9016, 904, $$Quelle annotation marque la classe principale d'une application Spring Boot ?$$,
 ARRAY[$$@SpringBootApplication$$, $$@Entity$$, $$@Table$$, $$@Id$$],
 0, $$@SpringBootApplication active la configuration automatique.$$),
(9017, 904, $$Quelle annotation expose une classe comme contrôleur REST ?$$,
 ARRAY[$$@Service$$, $$@RestController$$, $$@Repository$$, $$@Bean$$],
 1, $$@RestController reçoit les requêtes HTTP et renvoie du JSON.$$),
(9018, 904, $$À quoi sert l'injection de dépendances ?$$,
 ARRAY[$$À copier des fichiers$$, $$À laisser Spring fournir les objets dont une classe a besoin$$, $$À chiffrer les classes$$, $$À compiler plus vite$$],
 1, $$Spring crée les objets et les passe au constructeur des classes qui en ont besoin.$$),
(9019, 904, $$Quel fichier contient les propriétés de configuration ?$$,
 ARRAY[$$pom.xml$$, $$application.properties$$, $$README.md$$, $$.gitignore$$],
 1, $$application.properties regroupe le port, la base de données, etc.$$),
(9020, 904, $$Quelle interface Spring Data fournit save() et findAll() ?$$,
 ARRAY[$$JpaRepository$$, $$Runnable$$, $$Serializable$$, $$Comparable$$],
 0, $$JpaRepository offre les opérations de base sans écrire de SQL.$$);

INSERT INTO questions (id, quiz_id, text, correct_index, explanation) OVERRIDING SYSTEM VALUE
SELECT id, quiz_id, text, correct_index, explanation FROM new_q
ON CONFLICT DO NOTHING;

-- unnest ... WITH ORDINALITY splits the array into rows numbered 1, 2, 3, 4.
-- We store the position as 0..3, which is what correct_index refers to.
INSERT INTO question_options (question_id, options_order, options)
SELECT n.id, (o.ord - 1)::int, o.opt
FROM new_q n
CROSS JOIN LATERAL unnest(n.options) WITH ORDINALITY AS o(opt, ord)
ON CONFLICT DO NOTHING;

-- Export the published seeded questions to a file INSIDE the container,
-- so the attempts script (another database) can read them.
COPY (
    SELECT q.id, z.id, z.title, z.user_id, q.text, q.correct_index
    FROM questions q JOIN quizzes z ON z.id = q.quiz_id
    WHERE z.id BETWEEN 901 AND 999 AND z.status = 'PUBLISHED'
    ORDER BY q.id
) TO '/tmp/published_questions.csv' CSV;

SELECT status, count(*) AS quizzes FROM quizzes WHERE id BETWEEN 901 AND 999 GROUP BY status;