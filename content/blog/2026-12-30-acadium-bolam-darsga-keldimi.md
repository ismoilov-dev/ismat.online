---
title: "Acadium: \"Bolam darsga keldimi?\" degan savolga javob"
date: 2026-12-30
lang: uz
description: O'quv markazlari uchun CRM'ni Go'da qanday qurdim va davomatni telefon orqali belgilash nega o'ylaganimdan murakkab chiqdi.
tags:
  - go
  - postgresql
  - react
  - flutter
  - crm
  - startup
draft: false
---
O'quv markazida ota-ona eng ko'p beradigan savol bitta: "Bolam bugun darsga keldimi?" Admin javob berish uchun o'qituvchini topadi, o'qituvchi jurnalni ochadi. Uy vazifasi esa Telegram guruhda, boshqa xabarlar orasida qolib ketadi.

Mentorlik qilib yurib shu muammolarga o'zim ham duch kelganman. Acadium shundan boshlandi: davomat, jadval, uy vazifasi, baho va imtihonlar bitta joyda turadi. O'qituvchi bir marta belgilaydi, ota-ona telefonida ko'radi.

## Texnologiya

Tester'da Go'ni o'ylab ko'rib, oxiri Django'ni tanlagandim. Acadium'ning backend'ini esa **Go + PostgreSQL**'da yozdim. Veb-panel **React + TypeScript**'da, o'quvchi va ota-ona ilovasi **Flutter**'da.

O'quvchi va ota-ona uchun alohida ilova qilmadim. Ilova bitta, kim kirganiga qarab o'z ekrani ochiladi.

## Davomat

Eng qiziq qismi shu bo'ldi. O'quvchi markazga kelsa, telefoni uni o'zi belgilaydi. Eshitishga oson, lekin savollar darrov chiqadi.

**Uydan turib belgilab bo'ladimi?** Telefon faqat koordinatani yuboradi, qarorni server chiqaradi. U markazgacha masofani o'zi hisoblaydi, belgilangan radiusdan tashqarida bo'lsa, qabul qilmaydi.

**Dars yo'q kuni-chi?** Server guruh jadvaliga qaraydi. Dars kuni bo'lmasa yoki dars tugagan bo'lsa, davomat yopiq. Ochilishi ham dars boshlanganidan 30 daqiqa keyin.

**Server soati boshqa bo'lsa-chi?** Server UTC'da ishlasa, Toshkentdagi 18:45 unga 13:45 bo'lib ko'rinadi. Shuning uchun hamma tekshiruv Toshkent vaqtida ketadi va bunga alohida test yozilgan. Yakshanba uchun ham: Go'da yakshanba 0, bizning jadvalda 7.

GPS ishlamasa yoki o'quvchining telefoni bo'lmasa, davomatni qo'lda belgilasa bo'ladi. Avtomatika qulay, lekin yagona yo'l bo'lmasligi kerak.

## Bitta o'quvchi, ikkita markaz

Boshida o'quvchi bitta markazda o'qiydi deb hisoblaganman. Hayotda bola matematikaga bir joyga, ingliz tiliga boshqa joyga boradi. Telefon raqami esa bitta. Noyabrda bazani o'zgartirib, bitta raqam bilan bir nechta markazda o'qish imkonini qo'shdim.

## Hozir

Acadium ishlab turibdi, Android ilovasi bor, iPhone versiyasi keyinroq chiqadi. Oxirgi kunlarda filiallar, tariflar va moliya bo'limini qo'shdim.

O'quv markazingiz bo'lsa, demo so'rab ko'ring: [acadium.uz](https://acadium.uz)
