<div align="center">

<img src="./frontend/public/brand/logo.svg" width="160" alt="OMOMAJI Logo">

# オモマヂ - OMOMAJI

### 思い出と、もっと間近に。

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

**写真や資料に、そのときの思いを残す。**

[オモマヂを利用する](https://omomaji.duckdns.org)

</div>

---

## Overview

写真や資料を、ただ保存するだけで終わらせない。

オモマヂは、画像やPDFにメモを紐づけることで、
その記録にまつわる思い出や知識、気づきを
保存・共有することができるWebアプリケーションです。

写真の好きな場所にマーカーを配置し、
その場所にまつわるエピソードを記録する。

資料のページごとに、自分なりの考えや補足情報を書き残す。

そして、その記録を誰かと共有する。

記録と記憶を結びつけ、
いつでも振り返ることができる場所を提供します。

本アプリケーションは、法政大学のPBLにおける
Webアプリケーション開発の一環として制作しました。

## Table of Contents

- [Features](#features)
- [Design Concept](#design-concept)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database Design](#database-design)
- [Directory Structure](#directory-structure)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Security](#security)
- [Limitations](#limitations)
- [Future Work](#future-work)
- [Author](#author)

## Features

### 記録の管理

画像やPDFをアップロードし、
一つの記録として管理できます。

- 画像・PDFのアップロード
- 記録の一覧表示
- タイトルによる検索
- ファイル種別による絞り込み
- 記録の並べ替え
- タイトルの編集・記録の削除

対応するファイル形式は以下の通りです。

| ファイル形式 | 保存方法 |
| --- | --- |
| JPEG / JPG | そのまま保存 |
| PNG | そのまま保存 |
| WebP | そのまま保存 |
| HEIC / HEIF | JPEGに変換 |
| MPO | 先頭画像をJPEGに変換 |
| PDF | そのまま保存 |

画像形式は拡張子だけでなく、
ファイルの内容に基づいて判定します。

### 位置情報を持つメモ

画像上の任意の位置にマーカーを配置し、
その位置に関連する情報をメモとして保存できます。

- マーカーの配置
- マーカーのクリックによるメモの表示
- メモの作成・編集・削除
- メモへの画像添付
- メモウィンドウの移動・最小化
- 画像の拡大・縮小

マーカーの位置は正規化座標として管理しているため、
画像の表示サイズが変化しても、
対応する位置にマーカーを表示できます。

### PDFの閲覧

PDFをブラウザ上で閲覧し、
ページごとにメモを管理できます。

- 前後のページへの移動
- ページ番号の指定による移動
- 拡大・縮小
- ページごとのマーカー・メモ管理

講義資料や論文、各種ドキュメントに対する
補足情報の記録にも利用できます。

### 記録の共有

ユーザーごとに発行される公開IDを利用して、
他のユーザーに記録を共有できます。

- ユーザーIDによる共有
- 共有した記録の管理
- 共有された記録の閲覧
- 共有の解除
- 所有者と閲覧者の権限制御

共有時に記録そのものを複製するのではなく、
既存の記録に対する閲覧権限を付与します。

そのため、所有者が記録やメモを更新した場合、
共有先のユーザーも更新後の内容を閲覧できます。

### アカウント管理

- ユーザー登録
- ログイン・ログアウト
- JWTによる認証
- 表示名の変更
- パスワードの変更
- プロフィール画像の設定・削除
- ユーザーIDの確認・コピー

## Design Concept

### 記録と記憶を結びつける

オモマヂでは、写真や資料を単なるファイルとしてではなく、
思い出や知識を持つ一つの記録として扱います。

フィルム写真やアルバムを想起させる
落ち着いた色彩と、温かみのあるデザインを採用しています。

主なデザイン方針は以下の通りです。

- ノスタルジックで温かみのある配色
- 写真や資料そのものを中心とした画面構成
- 直感的なマーカー操作
- 閲覧を妨げないメモウィンドウ
- 統一感のあるナビゲーション
- スマートフォンでの利用を考慮した画面設計

機能性だけでなく、
記録を振り返る体験そのものを大切にしています。

## Technology Stack

### Frontend

| 技術 | 用途 |
| --- | --- |
| Next.js | Webアプリケーションフレームワーク |
| React | UIコンポーネントの構築 |
| TypeScript | 型安全なフロントエンド開発 |
| React-PDF | PDFの表示 |
| Lucide React | アイコンの表示 |
| Klee One | フォント |

### Backend

| 技術 | 用途 |
| --- | --- |
| Python 3.12 | バックエンドの実装 |
| FastAPI | REST APIの構築 |
| Uvicorn | ASGIサーバー |
| SQLModel | データベースモデル・ORM |
| Alembic | データベースマイグレーション |
| PyJWT | JWTの生成・検証 |
| pwdlib / Argon2 | パスワードのハッシュ化 |
| Pillow | 画像の検証・変換 |
| pillow-heif | HEIC・HEIF画像の読み込み |
| pypdf | PDFの検証・ページ数の取得 |
| uv | Pythonの依存関係管理 |

### Database

| 技術 | 用途 |
| --- | --- |
| PostgreSQL 17 | リレーショナルデータベース |

### Infrastructure

| 技術 | 用途 |
| --- | --- |
| Docker | コンテナによる実行環境の構築 |
| Docker Compose | 複数コンテナの管理 |
| Oracle Cloud Infrastructure | 本番サーバー |
| Ubuntu | サーバーOS |
| Caddy | リバースプロキシ・HTTPS通信 |
| DuckDNS | DNS管理 |
| Git / GitHub | バージョン管理 |

## System Architecture

### Development Environment

```mermaid
flowchart LR
    Browser["Browser"]

    subgraph Docker["Docker Compose"]
        Frontend["Next.js<br/>Port 3000"]
        Backend["FastAPI<br/>Port 8000"]
        DB[("PostgreSQL<br/>Port 5432")]
        Storage[("Record Storage")]

        Backend --> DB
        Backend --> Storage
    end

    Browser -->|"HTTP :3000"| Frontend
    Browser -->|"REST API :8000"| Backend
```

開発環境では、フロントエンド、バックエンド、
データベースをそれぞれ独立したコンテナとして起動します。

ソースコードをコンテナ内にマウントすることで、
ローカル環境での開発を行います。

### Production Environment

```mermaid
flowchart TD
    Browser["User / Browser"]
    DNS["DuckDNS"]

    subgraph OCI["Oracle Cloud Infrastructure"]
        subgraph Docker["Docker Compose"]
            Caddy["Caddy"]
            Frontend["Next.js"]
            Backend["FastAPI"]
            DB[("PostgreSQL")]
            Storage[("File Storage")]

            Caddy -->|"/"| Frontend
            Caddy -->|"/api/*"| Backend
            Backend --> DB
            Backend --> Storage
        end
    end

    Browser -.->|"DNS Resolution"| DNS
    Browser -->|"HTTPS :443"| Caddy
```

本番環境ではCaddyをリバースプロキシとして使用し、
リクエストのパスに応じて転送先を切り替えます。

| リクエスト | 転送先 |
| --- | --- |
| `/` | Next.js |
| `/api/*` | FastAPI |

外部に公開するアプリケーション用ポートは
HTTPの80番およびHTTPSの443番です。

フロントエンド、バックエンド、データベースの
各ポートは直接公開しません。

### Persistent Storage

データベースやアップロードされたファイルは、
Docker Volumeを使用して永続化しています。

| Volume | 用途 |
| --- | --- |
| db-data | PostgreSQLのデータ |
| record-data | 記録・添付画像・プロフィール画像 |
| caddy-data | TLS証明書などのデータ |
| caddy-config | Caddyの設定データ |

## Database Design

```mermaid
erDiagram
    USERS ||--o{ RECORDS : owns
    USERS ||--o{ RECORD_SHARES : receives
    RECORDS ||--o{ MEMOS : contains
    RECORDS ||--o{ RECORD_SHARES : shares
    MEMOS ||--o{ ATTACHMENTS : contains
```

| テーブル | 管理する情報 |
| --- | --- |
| users | ユーザー・認証情報 |
| records | 画像・PDFなどの記録 |
| memos | メモの内容・ページ番号・座標 |
| attachments | メモに添付された画像 |
| record_shares | ユーザー間の記録共有情報 |

ファイル本体はファイルストレージに保存し、
ファイル名や関連情報をデータベースで管理しています。

データベースのスキーマ変更にはAlembicを使用しています。

## Directory Structure

主要なディレクトリおよびファイルの構成を以下に示します。

```text
.
├── README.md
├── .gitignore
├── .env.example
├── .env.production.example
├── Caddyfile
├── docker-compose.yml
├── docker-compose.prod.yml
│
├── backend/
│   ├── Dockerfile
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── security.py
│   ├── dependencies.py
│   ├── permissions.py
│   ├── storage.py
│   ├── attachment_storage.py
│   ├── avatar_storage.py
│   ├── deletion.py
│   ├── routers/
│   ├── alembic/
│   ├── alembic.ini
│   ├── pyproject.toml
│   └── uv.lock
│
└── frontend/
    ├── Dockerfile
    ├── Dockerfile.prod
    ├── app/
    ├── components/
    ├── contexts/
    ├── hooks/
    ├── lib/
    ├── public/
    ├── types/
    ├── package.json
    └── package-lock.json
```

### Backend

| ファイル・ディレクトリ | 役割 |
| --- | --- |
| main.py | FastAPIアプリケーションの初期化 |
| database.py | データベース接続 |
| models.py | データベースモデル |
| schemas.py | APIの入出力スキーマ |
| security.py | パスワード・JWTの処理 |
| dependencies.py | 認証などの依存関係 |
| permissions.py | 記録のアクセス権限制御 |
| storage.py | 記録ファイルの検証・保存 |
| attachment_storage.py | 添付画像の管理 |
| avatar_storage.py | プロフィール画像の管理 |
| deletion.py | 関連データの削除処理 |
| routers/ | 機能ごとのAPIルーティング |
| alembic/ | データベースマイグレーション |

### Frontend

| ディレクトリ | 役割 |
| --- | --- |
| app/ | ページ・ルーティング |
| components/ | UIコンポーネント |
| contexts/ | 認証状態などの共有 |
| hooks/ | カスタムフック |
| lib/ | API通信・共通処理 |
| public/ | 画像・ロゴなどの静的ファイル |
| types/ | TypeScriptの型定義 |

## Getting Started

ローカル環境での実行手順を以下に示します。

### Requirements

- Git
- Docker Engine または Docker Desktop
- Docker Compose
- OpenSSL

本プロジェクトの開発には、
Windows上のWSL2とDocker Engineを使用しました。

### 1. Clone Repository

```bash
git clone https://github.com/KaitoTakei0618/pbl_pj_2026autumn.git

cd pbl_pj_2026autumn
```

### 2. Environment Variables

開発環境用の環境変数ファイルを作成します。

```bash
cp .env.example .env
```

JWTの秘密鍵を生成します。

```bash
openssl rand -hex 64
```

生成した値を `.env` の
`JWT_SECRET_KEY` に設定してください。

```dotenv
JWT_SECRET_KEY=your_generated_secret_key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

| 環境変数 | 説明 |
| --- | --- |
| JWT_SECRET_KEY | JWTの署名に使用する秘密鍵 |
| JWT_ALGORITHM | JWTの署名アルゴリズム |
| ACCESS_TOKEN_EXPIRE_MINUTES | アクセストークンの有効期限（分） |

実際の秘密鍵を含む `.env` ファイルは
GitHubに公開しないでください。

### 3. Start Containers

Docker Engineが起動していることを確認します。

WSL2上でDocker Engineを使用する場合、
必要に応じて以下を実行します。

```bash
sudo service docker start
```

コンテナをビルド・起動します。

```bash
docker compose up -d --build
```

起動状態を確認します。

```bash
docker compose ps
```

PostgreSQLの起動を確認します。

```bash
docker compose exec db pg_isready -U postgres -d postgres
```

### 4. Database Migration

PostgreSQLが起動した後、
Alembicを使用してデータベースを初期化します。

```bash
docker compose exec backend uv run alembic upgrade head
```

### 5. Access Application

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |
| ReDoc | http://localhost:8000/redoc |

フロントエンドには
`http://localhost:3000` からアクセスしてください。

開発環境では、CORS設定との整合性を保つため、
`127.0.0.1` ではなく `localhost` を使用してください。

### 6. Health Check

バックエンドとデータベースの接続を確認します。

```bash
curl http://localhost:8000/db-check
```

正常に接続できている場合、
以下のレスポンスが返されます。

```json
{
  "status": "ok",
  "result": 1
}
```

### 7. Stop Containers

```bash
docker compose stop
```

コンテナを再起動する場合は以下を実行します。

```bash
docker compose up -d
```

データを保持する場合は、
Docker Volumeを削除しないように注意してください。

## Deployment

本番環境はOracle Cloud Infrastructure上に構築しています。

公開URL：

https://omomaji.duckdns.org

### Server Specifications

| 項目 | 構成 |
| --- | --- |
| Cloud Provider | Oracle Cloud Infrastructure |
| Region | Japan East (Tokyo) |
| Instance | VM.Standard.E2.1.Micro |
| Architecture | x86_64 |
| OS | Ubuntu 24.04 LTS |
| Memory | 1 GB |
| Swap | 2 GB |
| Reverse Proxy | Caddy |
| Protocol | HTTPS |

### Deployment Strategy

本番サーバーのメモリ容量が限られているため、
Dockerイメージのビルドはローカル環境で行います。

ビルド済みのイメージを本番サーバーへ転送し、
本番サーバーではコンテナの起動のみを行います。

```mermaid
flowchart LR
    Source["Source Code"]
    Build["Docker Build"]
    Archive["Docker Save"]
    Transfer["SCP Transfer"]
    Load["Docker Load"]
    Deploy["Docker Compose Up"]

    Source --> Build
    Build --> Archive
    Archive --> Transfer
    Transfer --> Load
    Load --> Deploy
```

### 1. Build Production Images

ローカル環境で以下を実行します。

フロントエンド：

```bash
docker build \
  --platform linux/amd64 \
  -f frontend/Dockerfile.prod \
  --build-arg NEXT_PUBLIC_BACKEND_HOST=/api \
  -t omomaji-frontend:prod \
  frontend
```

バックエンド：

```bash
docker build \
  --platform linux/amd64 \
  -f backend/Dockerfile \
  -t omomaji-backend:prod \
  backend
```

### 2. Export Production Images

```bash
docker save \
  omomaji-frontend:prod \
  omomaji-backend:prod \
  | gzip -1 > omomaji-images.tar.gz
```

### 3. Transfer Files

以下のファイルをSCPなどで本番サーバーに転送します。

- omomaji-images.tar.gz
- docker-compose.prod.yml
- Caddyfile
- .env.production.example

本番サーバーには、
Docker EngineおよびDocker Composeを
事前にインストールしておく必要があります。

### 4. Load Production Images

本番サーバー側で以下を実行します。

```bash
docker load -i omomaji-images.tar.gz
```

PostgreSQLとCaddyのイメージも取得します。

```bash
docker pull postgres:17

docker pull caddy:2
```

### 5. Configure Environment Variables

本番環境用の環境変数ファイルを作成します。

```bash
cp .env.production.example .env.production

chmod 600 .env.production
```

PostgreSQLのパスワードを生成します。

```bash
openssl rand -hex 32
```

JWTの秘密鍵を生成します。

```bash
openssl rand -hex 64
```

生成した値と使用するドメインを
`.env.production` に設定します。

```dotenv
APP_DOMAIN=example.com
APP_ORIGIN=https://example.com
POSTGRES_PASSWORD=replace_with_random_password
JWT_SECRET_KEY=replace_with_random_secret_key
```

| 環境変数 | 説明 |
| --- | --- |
| APP_DOMAIN | アプリケーションのドメイン |
| APP_ORIGIN | CORSで許可するオリジン |
| POSTGRES_PASSWORD | PostgreSQLのパスワード |
| JWT_SECRET_KEY | JWTの署名に使用する秘密鍵 |

本番環境では、
JWTの署名アルゴリズムをHS256、
アクセストークンの有効期限を60分に設定しています。

### 6. Configure Network

本番環境の構築にあたり、
以下のネットワーク設定が必要です。

- ドメインとサーバーのIPアドレスの関連付け
- インターネットへの接続設定
- TCP 80番ポートの許可
- TCP 443番ポートの許可
- サーバー管理用SSHの接続設定

CaddyによるTLS証明書の自動取得を利用し、
HTTPS通信を実現しています。

### 7. Start Production Containers

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  up -d --no-build --pull never
```

本番環境では、PostgreSQLのヘルスチェックによって
データベースの起動を確認した後、
バックエンドコンテナを起動します。

バックエンドの起動時に
Alembicによるマイグレーションを自動実行します。

### 8. Verify Deployment

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  ps
```

```bash
curl https://example.com/api/db-check
```

`example.com` は実際に使用するドメインに置き換えてください。

### Memory Optimization

本番サーバーのメモリ容量を考慮し、
PostgreSQLの設定を以下のように調整しています。

| Parameter | Value |
| --- | --- |
| shared_buffers | 32 MB |
| work_mem | 2 MB |
| maintenance_work_mem | 32 MB |
| max_connections | 20 |

また、サーバーに2GBのスワップ領域を確保しています。

これらの設定とローカル環境での事前ビルドによって、
限られたメモリ容量での運用を図っています。

## Security

本アプリケーションでは、
以下のセキュリティ対策を実装しています。

- OAuth2 Password Flowを利用した認証
- JWTによるアクセストークン管理
- Argon2によるパスワードのハッシュ化
- 記録の所有者・共有ユーザーに対する権限制御
- アップロードファイルの内容・サイズの検証
- UUIDによる保存ファイル名の生成
- ファイルパスの検証
- 環境変数による機密情報の管理
- HTTPSによる通信の暗号化
- 本番データベースの外部への直接公開の制限

## Limitations

現在の実装には以下の制約があります。

| 項目 | 制約 |
| --- | --- |
| アップロードファイルサイズ | 最大20MB |
| 画像の画素数 | 最大5000万画素 |
| メモ数 | 画像1枚またはPDFの各ページにつき最大2件 |
| 添付画像数 | メモ1件につき最大5件 |
| 共有権限 | 閲覧専用 |
| HEIC・HEIF | JPEGに変換して保存 |
| MPO | 先頭画像のみをJPEGに変換して保存 |
| アニメーション画像 | 非対応 |
| 暗号化されたPDF | 非対応 |

また、現在の本番環境は小規模なサーバーで運用しており、
多数のユーザーによる同時アクセスや
長時間の高負荷運用については十分な検証を行っていません。

## Future Work

今後の改善・拡張案を以下に示します。

- タグ・カテゴリによる記録の分類
- メモの全文検索
- 複数人による記録の共同編集
- 記録やメモのエクスポート
- AIを利用した記録の整理・要約
- アップロード画像の最適化
- モバイル環境における操作性の改善
- アクセストークン管理の改善
- データのバックアップ・復元機能
- 本番環境の監視・負荷対策

## Author

Kaito Takei

Hosei University  
Faculty of Science and Engineering  
Department of Applied Informatics

PBL Web Application Development Project 2026

---

<div align="center">

**オモマヂ - OMOMAJI**

思い出と、もっと間近に。

[Open Application](https://omomaji.duckdns.org)

</div>