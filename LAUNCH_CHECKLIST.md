# ReleaseNote 公開チェックリスト（.vsixには含まれません）

- [x] Publisher ID：`tabulane`、サポートメール：`tabulane.support@gmail.com`
- [ ] Gumroad商品「ReleaseNote Pro」を作成しLicense keyを有効化（価格 $29）
- [ ] 商品URLを `releasenote.purchaseUrl`、product_id を `releasenote.gumroadProductId` のdefaultに設定
- [ ] PayPal Connect は接続しない
- [ ] `npm test` / `npm run package` 成功を確認
- [x] GitHubリポジトリ tabulane/releasenote を作成しpush
- [x] GitHub Actions CI 成功
- [x] GitHub Release v1.0.0 公開（VSIX添付）
- [ ] Marketplace Trusted Publishing ポリシーを追加（tabulane / releasenote / publish.yml）
- [ ] publish ワークフローを実行し公開
