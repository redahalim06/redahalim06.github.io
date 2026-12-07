# ⚡ Fiche express — Kubernetes (TD 1 à 8)

> La version courte. Pour le détail : `fiche-revision-globale.md`.

---

## 🧠 L'idée centrale
**Kubernetes est déclaratif** : tu décris l'état voulu en YAML, et Kubernetes corrige en boucle pour que l'état réel y corresponde. 🖼️ Un thermostat.

---

## 🛠️ Les outils
| Outil | Rôle |
|---|---|
| **Docker** | Construit les images |
| **Kubernetes** | Lance, surveille, relance les conteneurs (le serveur) |
| **kubectl** | Donne les ordres à Kubernetes (le client) |
| **Minikube** | Mini-cluster d'1 nœud sur ton Mac |
| **Helm** | Installe des applis entières (paquets) |

**Sur ton Mac :** Docker Desktop (VM) → conteneur `minikube` (= le nœud) → containerd → tes pods.

---

## 🐳 Docker
- **Image** = modèle figé (une classe). **Conteneur** = image qui tourne (un objet).
- **Dockerfile** = recette d'**une** image. **Compose** = lance **plusieurs** conteneurs. Kubernetes remplace Compose.
- **`latest`** = à éviter : version imprévisible, et l'image est retéléchargée à chaque fois.
- Docker Desktop et Minikube ont **deux stocks d'images séparés** → `minikube image load`.

---

## 🏗️ L'architecture
- **Nœud** = une machine. **Pod** = une unité qui tourne dessus (≠ un serveur).
- **API server** = porte d'entrée · **etcd** = base de données · **scheduler** = choisit le nœud · **kubelet** = lance les conteneurs · **kube-proxy** = réseau · **CoreDNS** = DNS.
- **Namespace** = un dossier logique (`-n` pour le choisir, `-A` pour tous). Pas d'isolation réseau.

---

## 📦 Les objets
| Objet | Rôle | Image |
|---|---|---|
| **Pod** | Ce qui tourne. Jetable : remplacé, jamais réparé | Un gobelet |
| **ReplicaSet** | Garde N pods en vie | Le compteur |
| **Deployment** | Gère les versions (mises à jour, rollback) | Le chef |
| **StatefulSet** | Pods à **nom fixe** + **leur propre disque** (bases de données) | Un volume Docker par conteneur |
| **DaemonSet** | **1 pod par machine** (node-exporter, kube-proxy) | Un concierge par immeuble |

- **Réplica = un pod.** `replicas: 10` = 10 pods, 1 ReplicaSet.
- Conteneur mort → **kubelet** le relance dans le même pod (`RESTARTS` +1). Pod mort → le **ReplicaSet** en crée un nouveau.
- Changer `replicas` = même ReplicaSet. Changer le **template** (image…) = nouveau ReplicaSet (**rolling update**, sans coupure). L'ancien reste à 0 pour le rollback.
- **Stateless** (web) → plusieurs pods OK. **Stateful** (base) → 1 pod ou StatefulSet.

---

## 🏷️ Labels et selectors
- **Label** = badge (qui je suis). **Selector** = recherche (qui je cherche).
- Tout se retrouve **par label**, jamais par nom ou IP.
- Le selector d'un Deployment est **immuable** → n'y mettre que `app`.

---

## 📄 YAML
- `spec` = ce que je veux · `status` = ce qui est (rempli par le cluster).
- `create` = erreur si ça existe · **`apply`** = crée ou met à jour (**idempotent**).
- `delete -f` supprime l'**objet**, pas le fichier.
- `edit` = modif hors fichier, écrasée au prochain `apply`.

---

## 🌐 Réseau
- **Service** = adresse **fixe** devant des pods qui changent d'IP. 🖼️ Le standard téléphonique.
- Le vrai travail : **EndpointSlices** (liste des pods Ready) + **kube-proxy** (route le trafic).
- **ClusterIP** = interne seulement · **NodePort** = port 30000-32767 sur le nœud · **LoadBalancer** = IP externe (cloud).
- DNS : `db` (même namespace) ou `service.namespace`. Inconnu depuis le Mac.
- **port-forward** `LOCAL:DISTANT` = tunnel de **debug** vers un pod. Bloque le terminal. Meurt si le pod change.
- `127.0.0.1` = n'écoute que la machine elle-même · `0.0.0.0` = écoute tout le monde.
- Erreurs : `Could not resolve host` = DNS · timeout = routage · `connection refused` = personne n'écoute.

## 🚪 Ingress
- **Reverse proxy** = l'accueil de l'hôtel, devant les serveurs.
- **Ingress** = règles HTTP (host + path → Service) + un **Ingress Controller** (sans lui, rien ne marche).
- **Hôte virtuel** = plusieurs sites sur une IP, triés par nom (`host:`). `nip.io` = DNS gratuit vers une IP.
- Ingress ≠ `minikube tunnel` (règles vs chemin réseau). Un Ingress ne vise que son namespace.

---

## 🔐 Config et sécurité
- **ConfigMap** = config (un `.env`). **Secret** = données sensibles en **base64 = PAS chiffré**. Protection = **RBAC**.
- **ServiceAccount** = identité · **token** = preuve · **RBAC** = droits. 🖼️ Un badge.
- **securityContext** : non-root, système de fichiers en lecture seule (sauf volumes) = moindre privilège.
- Jamais dans Git : kubeconfig, `.env`, secrets, webhooks.

---

## 💾 Stockage
- Le conteneur perd ses fichiers à sa recréation. `emptyDir` disparaît avec le pod.
- **PV** = l'offre (l'appart) · **PVC** = la demande (Claim) · `Bound` = lié.
- **StorageClass** + **provisioner** = crée les PV automatiquement.
- **RWO** = un seul **nœud** (pas un seul pod). PVC `Bound` = immuable (sauf la taille).
- `Retain` = les données restent · `Delete` = supprimées avec le PVC.

---

## ⎈ Helm
- **Chart** = paquet · **template** = YAML à trous (Twig) · **values** = ce qu'on met dans les trous · **release** = une installation.
- 2 installs du même chart = 1 chart, 2 releases indépendantes.
- `helm upgrade --install` = installe ou met à jour (idempotent). `rollback` = nouvelle révision.
- `deployed` ≠ pods qui tournent → vérifier avec `kubectl get pods`.
- Un PVC créé par un **StatefulSet** survit à `helm uninstall` (pas sur la liste de Helm).
- Une value au **mauvais chemin** est ignorée **en silence** → vérifier avec `helm show values`.

---

## 📊 Monitoring
**Prometheus mesure · Alertmanager prévient · Grafana affiche.**
- Prometheus en **pull** : il va lire `/metrics`. Cible muette → `up = 0` → DOWN.
- **Exporteur** = observe (node-exporter = la machine ; kube-state-metrics = les objets K8s).
- **CRD** = nouveau type d'objet (le formulaire). **Opérateur** = celui qui agit (l'employé). Modifier à la main → l'opérateur écrase.
- **ServiceMonitor** = dit à Prometheus quels Services lire (par labels).
- **Alerte** : `expr` (condition) + `for` (durée) + `severity` (routage). États : inactive → pending → firing.
- **Counter** = monte seulement · **gauge** = monte et descend.
- **Watchdog** = alerte permanente exprès (preuve que la chaîne marche).
- **PriorityClass** = priorité contre l'expulsion. Sans effet tant qu'un pod ne l'utilise pas.

---

## 🍎 Pièges Mac
- Commandes Linux du sujet → **Homebrew**.
- IP du nœud injoignable → `port-forward` ou `minikube tunnel`.
- `minikube service/dashboard/tunnel` bloquent le terminal → 2ᵉ onglet.
- Minikube ≤ RAM de Docker Desktop. `stop` = pause · `delete` = tout supprimé.

---

## 🔍 Debug
`get pods` → `describe` (Events) → `logs` → `get endpoints` → `--show-labels`.
**Lis l'erreur jusqu'au bout · corrige la 1ʳᵉ erreur d'abord · une seule modif à la fois · revérifie.**
