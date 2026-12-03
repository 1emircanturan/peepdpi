# WinGet Manifests — peepDPI (Turkey Edition)

Bu klasör, `peepDPI` (Türkiye Sürümü) için resmi **Windows Package Manager (`winget`)** v1.6.0 şemasına uygun manifest dosyalarını içerir:

```
winget/manifests/p/peepDPI/peepDPI-Turkey/<version>/
├── peepDPI.peepDPI-Turkey.yaml
├── peepDPI.peepDPI-Turkey.installer.yaml
├── peepDPI.peepDPI-Turkey.locale.en-US.yaml
└── peepDPI.peepDPI-Turkey.locale.tr-TR.yaml
```

## `microsoft/winget-pkgs` Deposuna Gönderme

1. `winget-pkgs` deposunu fork'layın: https://github.com/microsoft/winget-pkgs
2. `winget/manifests/p/peepDPI/peepDPI-Turkey/<version>/` klasörünü fork'unuzdaki `manifests/p/peepDPI/peepDPI-Turkey/<version>/` altına kopyalayın.
3. Yerel doğrulama yapın:
   ```powershell
   winget validate --manifest manifests\p\peepDPI\peepDPI-Turkey\1.0.7
   ```
4. `microsoft/winget-pkgs` deposuna Pull Request açın. Onaylandıktan sonra kullanıcılar şu komutla tek satırda kurabilir:
   ```powershell
   winget install peepDPI.peepDPI-Turkey
   ```

> Uluslararası / Evrensel sürüm manifestleri için: [peepDPI/peepDPI-Global](https://github.com/peepDPI/peepDPI-Global)
