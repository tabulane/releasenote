# ReleaseNote 公開チェックリスト（.vsixには含まれません）

- [x] Publisher ID：`tabulane`、サポートメール：`tabulane.support@gmail.com`
- [x] Gumroad商品「ReleaseNote Pro」を作成しLicense keyを有効化（価格 $29、Publish済み）
      https://tabulane.gumroad.com/l/releasenote-pro
- [x] 商品URLを `releasenote.purchaseUrl`、product_id を `releasenote.gumroadProductId` のdefaultに設定済み
- [x] PayPal Connect は接続していない
- [x] `npm test` / `npm run package` 成功を確認
- [x] GitHubリポジトリ tabulane/releasenote を作成しpush
- [x] GitHub Actions CI 成功
- [x] GitHub Release v1.0.0 公開（VSIX添付）
- [x] Marketplace Trusted Publishing ポリシーを追加（tabulane / releasenote / publish.yml）
- [x] publish ワークフローを実行し公開（`Published tabulane.releasenote v1.0.0`、管理画面で Verifying 状態を確認）
