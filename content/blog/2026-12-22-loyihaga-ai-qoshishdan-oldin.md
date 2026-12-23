---
title: Loyihaga AI qo'shishdan oldin
date: 2026-12-23
lang: uz
description: "\"AI qo'shaylik\" degan gap oson. Qiyin qismi — uni qayerga
  qo'yish va qayerga qo'ymaslikni bilish."
tags:
  - ai
  - llm
  - mcp
  - python
  - product
draft: false
---
Oxirgi bir yilda eng ko'p eshitgan gapim: "Loyihaga AI qo'shaylik." Ko'pincha bu gapdan keyin "nima uchun?" degan savolga javob bo'lmaydi. AI tugma emas — uni joyiga qo'ysang, mahsulotni kuchaytiradi; noto'g'ri joyga qo'ysang, foydalanuvchini ham, serverni ham charchatadi.

Tester'da AI'ni bitta joyga qo'shdim va bitta joyga ataylab qo'shmadim. Shu tajribadan chiqqan amaliy narsalarni yozaman.

## AI — mahsulot emas, xususiyat

AI'dan boshlamang, muammodan boshlang. Tester'da o'qituvchilar eng ko'p vaqtni savol yozishga sarflayotganini ko'rdim. Mana shu — real og'riq. AI'ni aynan shu yerga qo'shdim: o'qituvchi "kasrlar mavzusida 15 ta savol" deydi, savollar o'zi paydo bo'ladi.

Agar "AI bor" deyish uchun AI qo'shsangiz, foydalanuvchi buni bir hafta ichida unutadi. Agar real ishini tezlashtirsangiz, har kuni ishlatadi.

## Chegarani aniq torting

Eng muhim qaror — nimani AI qiladi, nimani kod qiladi. Qoidam oddiy: natijasi aniq va takrorlanadigan bo'lishi kerak bo'lgan joyda AI ishlatmayman.

Tester'da anti-cheat mantiqi — ko'chirishni aniqlash, hodisalarni yozish — butunlay kodda. Buni hech qachon AI'ga bermayman, chunki u yerda "balki" bo'lishi mumkin emas. AI faqat ijod kerak bo'lgan joyda: savol matnini yozishda.

Ikkalasini aralashtirsangiz, tizim nega bir xil kirishga har safar boshqacha javob berayotganini tushunolmay qolasiz.

## Chiqqan natijaga ishonmang — tekshiring

LLM ishonch bilan noto'g'ri javob beradi. Shuning uchun uning har bir javobini xom holda qabul qilmayman.

Tester'da har bir savolda aniq bitta to'g'ri javob bo'lishi shart. AI ba'zan ikkita to'g'ri variant yoki nol to'g'ri variant chiqaradi. Shuning uchun javob kodga kelgach tekshiriladi: variantlar soni to'g'rimi, to'g'ri javob bittami. Shart bajarilmasa, foydalanuvchiga ko'rsatilmaydi.

Qoida: AI chiqargan har qanday narsani, foydalanuvchiga yetib borishidan oldin, kod tekshirsin.

## Narx va kutish vaqtini unutmang

Demoda hammasi tez ko'rinadi. Haqiqiy foydalanuvchida ikki narsa biladi: har so'rov pul turadi va sekundlar seziladi.

Shuning uchun: og'ir so'rovlarni fon (async) rejimida bajaraman, bir xil so'rov natijasini keshlayman, va foydalanuvchiga "kutmoqda" holatini aniq ko'rsataman. AI sekin bo'lsayam mayli — lekin foydalanuvchi muzlagan ekranga qarab turmasin.

## AI ishlamay qolganda nima bo'ladi?

LLM API o'chadi, limit tugaydi, javob buziladi — bularning hammasi bo'ladi. Savol shu: AI yiqilsa, loyihangiz ham yiqiladimi?

Men AI'ni doim "ustiga qo'shilgan qatlam" qilib qo'yaman. Savol generatsiyasi ishlamay qolsa, o'qituvchi savolni baribir qo'lda kirita oladi. AI — tezlatgich, lekin yagona yo'l emas.

## Xulosa

AI qo'shish — model tanlash emas. Asosiy ish: qayerga qo'yishni, chegarani, tekshiruvni va yiqilganda nima bo'lishini oldindan hal qilish. Shular joyida bo'lsa, AI mahsulotni haqiqatan kuchaytiradi.

Men hozir aynan shu yondashuv bilan Lesson24'dagi loyihalarga AI qo'shib boryapman. Siz loyihangizda AI'ni qayerga qo'ygansiz — yoki qayerga qo'yishdan saqlanryapsiz?
