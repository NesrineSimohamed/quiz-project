-- Three courses (the extracted text, as if a teacher had uploaded a PDF).
-- $$...$$ is a quoting style that lets us write apostrophes freely.
INSERT INTO documents (id, user_id, file_name, extracted_text, uploaded_at) OVERRIDING SYSTEM VALUE
VALUES
(901, 901, 'Cours_Microservices.pdf',
 $$Une architecture en microservices découpe une application en petits services autonomes. Chaque service a une responsabilité précise, possède sa propre base de données et communique avec les autres par REST ou gRPC. Une API Gateway sert de point d'entrée unique : elle vérifie l'identité de l'utilisateur et redirige chaque requête vers le bon service. Un serveur de découverte comme Eureka permet aux services de se trouver par leur nom, et un serveur de configuration centralise leurs paramètres.$$,
 localtimestamp - interval '20 days'),
(902, 901, 'Cours_Bases_de_donnees.pdf',
 $$Une base de données relationnelle organise l'information en tables composées de lignes et de colonnes. Une clé primaire identifie de façon unique chaque ligne, et une clé étrangère relie une table à une autre. Le langage SQL permet de lire (SELECT), d'ajouter (INSERT), de modifier (UPDATE) et de supprimer (DELETE) des données. La clause WHERE filtre les lignes selon une condition. Une transaction respecte les propriétés ACID : atomicité, cohérence, isolation et durabilité.$$,
 localtimestamp - interval '18 days'),
(903, 902, 'Cours_Reseaux.pdf',
 $$Le modèle OSI décrit la communication réseau en sept couches, de la couche physique à la couche application. La couche réseau gère le routage des paquets grâce aux adresses IP. TCP garantit la livraison ordonnée des données, alors qu'UDP est plus rapide mais sans garantie. Le protocole DNS traduit un nom de domaine en adresse IP. HTTPS utilise le port 443 et chiffre les échanges. Le code HTTP 404 signifie que la ressource demandée est introuvable.$$,
 localtimestamp - interval '16 days')
ON CONFLICT DO NOTHING;

SELECT id, user_id, file_name, length(extracted_text) AS chars FROM documents WHERE id BETWEEN 901 AND 999;