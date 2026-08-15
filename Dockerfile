FROM node:20-slim

WORKDIR /app

# 設定
ENV NODE_ENV=development

# package.json をコピーしてキャッシュをクリアしつつインストール
COPY package*.json ./

# タイムアウト対策とリトライを設定してインストール
RUN npm config set fetch-retry-mintimeout 20000 \
    && npm config set fetch-retry-maxtimeout 120000 \
    && npm install

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
