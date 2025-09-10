# Test Documentation

Bu loyihada uchta xil test turi yozilgan: Unit testlar, Integration testlar va E2E testlar.

## Test Turlari

### 1. Unit Testlar (Birlik Testlari)
**Maqsad**: Har bir komponentni (service, controller) alohida test qilish.

**Joylashuvi**: 
- `src/factory/factory.service.spec.ts`
- `src/factory/factory.controller.spec.ts`
- `src/employee/employee.service.spec.ts`
- `src/employee/employee.controller.spec.ts`
- `src/app.controller.spec.ts`

**Xususiyatlari**:
- Mock obyektlar ishlatiladi
- Database bilan bog'lanmaydi
- Tez ishlaydi
- Har bir funksiyani alohida test qiladi

**Ishga tushirish**:
```bash
npm run test                # Barcha unit testlar
npm run test:watch         # Watch mode
npm run test:cov           # Coverage bilan
```

### 2. Integration Testlar (Integratsiya Testlari)
**Maqsad**: Service va database o'rtasidagi bog'lanishni test qilish.

**Joylashuvi**:
- `test/integration/factory.integration.spec.ts`
- `test/integration/employee.integration.spec.ts`

**Xususiyatlari**:
- Haqiqiy database (SQLite in-memory) ishlatiladi
- Service va repository o'rtasidagi bog'lanish test qilinadi
- Database operatsiyalari test qilinadi
- Concurrent operatsiyalar test qilinadi

**Ishga tushirish**:
```bash
npm run test:integration           # Barcha integration testlar
npm run test:integration:watch     # Watch mode
npm run test:integration:cov       # Coverage bilan
```

### 3. E2E Testlar (End-to-End Testlar)
**Maqsad**: Butun API ni HTTP so'rovlar orqali test qilish.

**Joylashuvi**:
- `test/app.e2e-spec.ts`

**Xususiyatlari**:
- HTTP so'rovlar orqali test qilinadi
- Haqiqiy database ishlatiladi
- Butun workflow test qilinadi
- Cascade delete test qilinadi
- Complex scenarios test qilinadi

**Ishga tushirish**:
```bash
npm run test:e2e               # E2E testlar
```

## Barcha Testlarni Ishga Tushirish

```bash
npm run test:all               # Barcha testlar
npm run test:all:cov           # Barcha testlar coverage bilan
```

## Test Qamrovi (Coverage)

Har bir test turi uchun alohida coverage hisoboti yaratiladi:
- Unit tests: `coverage/` papkasida
- Integration tests: `coverage-integration/` papkasida

## Test Ma'lumotlari

### Factory Tests
- ✅ Factory yaratish
- ✅ Barcha factorylarni olish
- ✅ ID bo'yicha factory topish
- ✅ Factory yangilash
- ✅ Factory o'chirish
- ✅ Xato holatlarni boshqarish

### Employee Tests
- ✅ Employee yaratish (factory bilan bog'langan)
- ✅ Barcha employeelarni olish
- ✅ ID bo'yicha employee topish
- ✅ Employee yangilash
- ✅ Employee factory o'zgartirish
- ✅ Employee o'chirish
- ✅ Cascade delete (factory o'chirilganda employee ham o'chadi)
- ✅ Xato holatlarni boshqarish

### Complex Scenarios
- ✅ To'liq workflow (factory yaratish → employee yaratish → yangilash → o'chirish)
- ✅ Concurrent operatsiyalar
- ✅ Referential integrity
- ✅ Database constraints

## Test Konfiguratsiyasi

### Jest Konfiguratsiyasi
- **Unit tests**: `jest` konfiguratsiyasi `package.json` da
- **Integration tests**: `test/jest-integration.json`
- **E2E tests**: `test/jest-e2e.json`

### Database Konfiguratsiyasi
- **Unit tests**: Mock repository
- **Integration/E2E tests**: SQLite in-memory database

## Xato Holatlar Test Qilingan

1. **NotFoundException**: Mavjud bo'lmagan ID lar uchun
2. **Validation errors**: Noto'g'ri ma'lumotlar uchun
3. **Database constraints**: Foreign key violations
4. **Concurrent operations**: Bir vaqtda bir nechta operatsiya

## Test Best Practices

1. **Isolation**: Har bir test mustaqil
2. **Clean state**: Har bir testdan oldin database tozalanadi
3. **Descriptive names**: Test nomlari aniq va tushunarli
4. **Comprehensive coverage**: Barcha funksiyalar va xato holatlar test qilingan
5. **Mock usage**: Unit testlarda mock obyektlar ishlatilgan
6. **Real database**: Integration va E2E testlarda haqiqiy database

## Testlarni Yozishda Qo'llanilgan Texnologiyalar

- **Jest**: Test framework
- **Supertest**: HTTP testing
- **TypeORM**: Database testing
- **SQLite**: In-memory database
- **NestJS Testing**: Module testing utilities

## Test Natijalarini Ko'rish

Testlar ishga tushirilgandan so'ng:
1. Console da natijalar ko'rsatiladi
2. Coverage hisoboti yaratiladi
3. HTML hisobotni `coverage/lcov-report/index.html` da ko'rish mumkin