import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { isIpodDedicatedSite } from '../utils/siteDomain';
import { InteractiveIpodDevice } from './InteractiveIpodDevice';
import { IpodEmulatorPage } from './IpodEmulatorPage';
import { IPOD_MODELS, MINI_COLORS } from '../utils/ipodSimulatorData';

const SHEETS_API_URL =
    'https://script.google.com/macros/s/AKfycbwI9VwqeAx5um5edW3Nau_0pZD7K97f8j4t8hU9mXpg5-O20-Huh5wUbYFikeNwQ0Sm/exec';

const extractSerial = (product) => {
    if (product.serial) return String(product.serial).trim().toUpperCase();
    const m = String(product.description || '').match(/SN:\s*([A-Z0-9]{8,14})/i);
    return m ? m[1].toUpperCase() : '';
};

const lookupByProduct = (map, product) => {
    if (!map || typeof map !== 'object') return undefined;
    if (map[product.id] !== undefined && map[product.id] !== '') return map[product.id];
    const sn = extractSerial(product);
    if (!sn) return undefined;
    if (map[sn] !== undefined && map[sn] !== '') return map[sn];
    if (map[sn.toLowerCase()] !== undefined && map[sn.toLowerCase()] !== '') return map[sn.toLowerCase()];
    return undefined;
};

const IPOD_PRODUCTS = [
    {
        id: 'classic-sd64-2000mah-800k',
        name: 'iPod Classic (64GB SD Mod)',
        subtitle: '64GB SD · 2000mAh · Хар · Хайрцагтай',
        category: 'classic',
        capacity: '64GB SD',
        color: 'Хар (Matte Black)',
        colorHex: '#1d1d1f',
        price: 800000,
        year: '2008–2009',
        dac: 'Cirrus Logic DAC',
        tag: '99% шинэ · 64GB SD + 2000mAh',
        includesCable: true,
        condition: '99% шинэ · 2000mAh (14 хоног), 64GB SD карт',
        description:
            '99% шинэ төлөвтэй, хайрцагтай iPod Classic (хар). 64GB SD карт (Flash Mod) болон 2000mAh өндөр багтаамжийн батарейтай тул энгийн HDD загвараас илүү хурдан, доргилт даах чадвартай, батарей 14 хоног барина. Санамж: дагалдах чихэвч оригинал биш.',
        frontImg: '/ipods/classic-sd64-2000mah-front.webp',
        backImg: '/ipods/classic-sd64-2000mah-box.webp',
        extraImg: '/ipods/classic-sd64-2000mah-accessories.webp',
        frontLabel: 'Урд',
        backLabel: 'Хайрцаг',
        extraLabel: 'Дагалдах',
        badgeTone: 'blue',
    },
    {
        id: 'classic-6-black-80gb',
        name: 'iPod Classic 6th Gen',
        subtitle: '80GB · Хар (Matte Black)',
        category: 'classic',
        capacity: '80GB',
        color: 'Хар (Black)',
        colorHex: '#1d1d1f',
        price: 500000,
        soldOut: true,
        year: '2007',
        dac: 'Cirrus Logic DAC',
        tag: 'Зарагдсан · Sold Out',
        includesCable: true,
        condition: 'Борлуулагдсан (Sold Out)',
        description:
            'Өнгөт Cover Flow цэстэй, 20,000 хүртэл дуу багтаах 80GB багтаамжтай 6-р үеийн iPod Classic. Матт хар металл нүүр маш цэвэрхэн, арын хром гэр стандарт хэрэглээний нарийн зураастай.',
        frontImg: '/ipods/classic-6-black-front.webp',
        backImg: '/ipods/classic-6-black-back.webp',
        badgeTone: 'sold',
    },
    {
        id: 'classic-5-black-60gb-pqtxl',
        name: 'iPod Video 5th Gen',
        subtitle: '60GB · Хар (A1136 · SN: ...PQTXL)',
        category: 'classic',
        capacity: '60GB',
        color: 'Хар (Black)',
        colorHex: '#1d1d1f',
        price: 700000,
        year: '2005',
        dac: 'Wolfson WM8758 DAC',
        tag: '99% шинэ · 60GB Wolfson',
        includesCable: true,
        condition: '99% шинэ · Урд, ар бараг зураасгүй',
        description:
            'Домогт Wolfson WM8758 аудио чиптэй 60GB хар iPod Video 5th Gen (A1136, SN: 4J5514PQTXL). 99% шинэ төлөвтэй — урд гялгар хар нүүр болон арын толин хром гэр маш цэвэр.',
        frontImg: '/ipods/classic-5-black-60gb-pqtxl-front.webp',
        backImg: '/ipods/classic-5-black-60gb-pqtxl-back.webp',
        badgeTone: 'slate',
    },
    {
        id: 'classic-5-black-60gb-a8txn',
        name: 'iPod Video 5th Gen',
        subtitle: '60GB · Хар (A1136 · SN: ...A8TXN)',
        category: 'classic',
        capacity: '60GB',
        color: 'Хар (Black)',
        colorHex: '#1d1d1f',
        price: 500000,
        year: '2005',
        dac: 'Wolfson WM8758 DAC',
        tag: '60GB · Wolfson DAC',
        includesCable: true,
        condition: 'Хэвийн ажиллагаатай · Дэлгэц тод',
        description:
            'Домогт Wolfson WM8758 аудио чиптэй 60GB хар iPod Video 5th Gen (A1136, SN: 8K6090A8TXN). Дэлгэц тод, ажиллагаа хэвийн. Ар талдаа "Keiichi Sakurai" сийлбэртэй.',
        frontImg: '/ipods/classic-5-black-60gb-a8txn-front.webp',
        backImg: '/ipods/classic-5-black-60gb-a8txn-back.webp',
        badgeTone: 'slate',
    },
    {
        id: 'classic-5-white-30gb-vkv9k',
        name: 'iPod Video 5th Gen',
        subtitle: '30GB · Цагаан (A1136 · SN: ...VKV9K)',
        category: 'classic',
        capacity: '30GB',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: 400000,
        year: '2005',
        dac: 'Wolfson WM8758 DAC',
        tag: '30GB · Wolfson DAC',
        includesCable: true,
        condition: 'Хэвийн ажиллагаатай · 30GB Wolfson',
        description:
            'Wolfson WM8758 аудио чиптэй 30GB цагаан iPod Video 5th Gen (A1136, SN: 8K7280VKV9K). Ажиллагаа бүрэн хэвийн (бодит төлөвийг зураг дээрээс үзнэ үү).',
        frontImg: '/ipods/classic-5-white-30gb-vkv9k-front.webp',
        backImg: '/ipods/classic-5-white-30gb-vkv9k-back.webp',
        badgeTone: 'amber',
    },
    {
        id: 'classic-5-black-30gb-jv9m',
        name: 'iPod Video 5th Gen',
        subtitle: '30GB · Хар (A1136 · SN: ...JV9M)',
        category: 'classic',
        capacity: '30GB',
        color: 'Хар (Black)',
        colorHex: '#1d1d1f',
        price: 400000,
        year: '2005',
        dac: 'Wolfson WM8758 DAC',
        tag: '30GB · Wolfson DAC',
        includesCable: true,
        condition: 'Ар тал цэвэрхэн · Хэвийн ажиллагаатай',
        description:
            'Wolfson WM8758 аудио чиптэй 30GB хар iPod Video 5th Gen (A1136, SN: 9C706A1JV9M). Арын хром гэр цэвэрхэн, ажиллагаа хэвийн (бодит төлөвийг зураг дээрээс үзнэ үү).',
        frontImg: '/ipods/classic-5-black-30gb-jv9m-front.webp',
        backImg: '/ipods/classic-5-black-30gb-jv9m-back.webp',
        badgeTone: 'slate',
    },
    {
        id: 'classic-4-u2-20gb',
        name: 'iPod 4th Gen (Хар нүүр)',
        subtitle: '20GB · Хар нүүр, цагаан Click Wheel (A1059 · SN: ...GPS9)',
        category: 'classic',
        capacity: '20GB',
        color: 'Хар / Цагаан Wheel',
        colorHex: '#1d1d1f',
        price: 350000,
        year: '2004',
        dac: 'Wolfson WM8975 DAC',
        tag: '20GB · Wolfson Mono',
        includesCable: true,
        condition: 'Хэвийн ажиллагаатай · Дэлгэц тод',
        description:
            '2004 оны монохром дэлгэц, Wolfson WM8975 дуугаралттай 20GB iPod 4th Gen (A1059, SN: JQ515WEGPS9 — хар нүүр, цагаан Click Wheel). Ажиллагаа хэвийн.',
        frontImg: '/ipods/classic-4-u2-20gb-front.webp',
        backImg: '/ipods/classic-4-u2-20gb-back.webp',
        badgeTone: 'slate',
    },
    {
        id: 'classic-3-white-20gb',
        name: 'iPod 3rd Gen (Touch Buttons)',
        subtitle: 'Бодит 20GB (Арын гэр 15GB) · Цагаан',
        category: 'classic',
        capacity: '20GB',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: 350000,
        year: '2003',
        dac: 'Wolfson WM8731 DAC',
        tag: '3rd Gen · Улаан товчлуур',
        includesCable: false,
        condition: 'Арын гэр 15GB, бодит 20GB · Залгуургүй (12V FW)',
        description:
            'Улаан гэрэлтдэг мэдрэгч товчлууртай домогт 2003 оны iPod 3rd Gen (A1040). Арын гэр дээр 15GB бичигтэй боловч бодит багтаамж нь 20GB. Wolfson WM8731 чиптэй. Анхаар: цэнэглэгч дагалдахгүй — 12V FireWire тусдаа 20,000 ₮.',
        frontImg: '/ipods/classic-3-20gb-front.webp',
        backImg: '/ipods/classic-3-20gb-back.webp',
        badgeTone: 'amber',
    },
    {
        id: 'classic-3-white-10gb',
        name: 'iPod 3rd Gen (Touch Buttons)',
        subtitle: '10GB · Цагаан (A1040)',
        category: 'classic',
        capacity: '10GB',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: 300000,
        year: '2003',
        dac: 'Wolfson WM8731 DAC',
        tag: '3rd Gen · Улаан товчлуур',
        includesCable: false,
        condition: 'Бие цэвэрхэн · Дэлгэц тод · Залгуургүй (12V FW)',
        description:
            '2003 оны анхны мэдрэгчтэй улаан гэрэлтдэг товчлуурт iPod 3rd Gen 10GB (A1040). Wolfson WM8731 аудио чиптэй, дэлгэц тод цэвэрхэн. Анхаар: цэнэглэгч дагалдахгүй — 12V FireWire тусдаа 20,000 ₮.',
        frontImg: '/ipods/classic-3-10gb-front.webp',
        backImg: '/ipods/classic-3-10gb-back.webp',
        badgeTone: 'amber',
    },
    {
        id: 'classic-4-photo-20gb',
        name: 'iPod 4th Gen Photo',
        subtitle: '20GB · Цагаан (Color Display)',
        category: 'classic',
        capacity: '20GB',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: 450000,
        year: '2005',
        dac: 'Wolfson WM8975 DAC',
        tag: 'Өнгөт дэлгэц · Wolfson',
        includesCable: true,
        condition: 'Урд бие маш цэвэрхэн · Дэлгэц тод',
        description:
            'Аудиофилуудын үнэлдэг Wolfson WM8975 чип болон өнгөт дэлгэц хосолсон 2005 оны загвар. Цомгийн ковер болон фото зураг харуулна. Урд тал болон Click Wheel цэвэрхэн.',
        frontImg: '/ipods/classic-4-photo-20gb-front.webp',
        backImg: '/ipods/classic-4-photo-20gb-back.webp',
        badgeTone: 'blue',
    },
    {
        id: 'classic-4-mono-40gb-a',
        serial: 'JQ429KMGPQ7',
        name: 'iPod 4th Gen (Click Wheel)',
        subtitle: '40GB · Цагаан (A1059 · SN: ...GPQ7)',
        category: 'classic',
        capacity: '40GB',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: 350000,
        year: '2004',
        dac: 'Wolfson WM8975 DAC',
        tag: 'Retro Mono · Wolfson',
        includesCable: true,
        condition: 'Дэлгэц тод · Хэвийн ажиллагаатай',
        description:
            '2004 оны жинхэнэ ретро цэнхэр-цагаан тусгалтай монохром дэлгэц, Wolfson WM8975 дулаан дуугаралттай 40GB загвар. Дэлгэцийн пиксел бүрэн бүтэн, хэвийн ажиллагаатай.',
        frontImg: '/ipods/classic-4-40gb-front.webp',
        backImg: '/ipods/classic-4-40gb-back.webp',
        badgeTone: 'amber',
    },
    {
        id: 'classic-4-mono-40gb-b',
        serial: '4J438C1FPQ7',
        name: 'iPod 4th Gen (Click Wheel #2)',
        subtitle: '40GB · Цагаан (A1059 · SN: ...FPQ7)',
        category: 'classic',
        capacity: '40GB',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: 230000,
        soldOut: true,
        year: '2004',
        dac: 'Wolfson WM8975 DAC',
        tag: 'Зарагдсан · Sold Out',
        includesCable: true,
        condition: 'Борлуулагдсан (Sold Out)',
        description:
            '40GB багтаамж, Wolfson WM8975 аудио чип бүхий 2004 оны A1059 загвар. Ажиллагаа бүрэн хэвийн. Анхаарах зүйл: дэлгэцийн доод ирмэг дээр жижиг хар пиксел толбо байгаа (зураг дээрээс шалгана уу).',
        frontImg: '/ipods/classic-4-40gb-b-front.webp',
        backImg: '/ipods/classic-4-40gb-b-back.webp',
        badgeTone: 'sold',
    },
    {
        id: 'classic-4-mono-15gb-dps9',
        serial: 'JQ52229DPS9',
        name: 'iPod 4th Gen (Click Wheel)',
        subtitle: 'Бодит 15GB (Арын гэр 20GB) · Цагаан (A1059 · SN: ...DPS9)',
        category: 'classic',
        capacity: '15GB',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: 350000,
        year: '2004',
        dac: 'Wolfson WM8975 DAC',
        tag: '15GB · Wolfson Mono',
        includesCable: true,
        condition: 'Хэвийн ажиллагаатай · Дэлгэцийн голд хөнгөн толботой',
        description:
            '2004 оны монохром дэлгэц, Wolfson WM8975 дуугаралттай iPod 4th Gen (A1059, SN: JQ52229DPS9). Арын гэр дээр 20GB бичигтэй боловч бодит багтаамж нь 15GB. Ажиллагаа бүрэн хэвийн (бодит төлөвийг зураг дээрээс үзнэ үү).',
        frontImg: '/ipods/classic-4-mono-15gb-dps9-front.webp',
        backImg: '/ipods/classic-4-mono-15gb-dps9-back.webp',
        badgeTone: 'amber',
    },
    {
        id: 'nano-4-orange-8gb',
        name: 'iPod Nano 4th Gen',
        subtitle: '8GB · Улбар шар (Orange)',
        category: 'nano',
        capacity: '8GB',
        color: 'Улбар шар (Orange)',
        colorHex: '#e06319',
        price: 200000,
        year: '2009',
        dac: 'Cirrus Logic CS42L58',
        tag: 'Маш цэвэрхэн · 8GB',
        includesCable: true,
        condition: 'Маш цэвэрхэн · Цэнэг сайн',
        description:
            'Тод улбар шар өнгийн аноджуулсан хөнгөн цагаан их биетэй 8GB iPod Nano 4 (A1285, SN: 5K9430DF3QW). Дэлгэц болон Click Wheel маш цэвэрхэн, цэнэг сайн барина. 30-pin USB кабель дагалдана.',
        frontImg: '/ipods/nano-4-orange-8gb-front.webp',
        backImg: '/ipods/nano-4-orange-8gb-back.webp',
        badgeTone: 'amber',
    },
    {
        id: 'nano-4-blue-8gb-b',
        name: 'iPod Nano 4th Gen',
        subtitle: '8GB · Цэнхэр (SN: ...Z3QS)',
        category: 'nano',
        capacity: '8GB',
        color: 'Цэнхэр (Electric Blue)',
        colorHex: '#2542b8',
        price: 200000,
        year: '2008',
        dac: 'Cirrus Logic CS42L58',
        tag: 'Шинээр ирсэн · 8GB',
        includesCable: true,
        condition: 'Хэвийн ажиллагаатай · Дэлгэц тод',
        description:
            'Гүн цэнхэр өнгийн аноджуулсан хөнгөн цагаан их биетэй 8GB iPod Nano 4 (A1285, SN: 6U842AMZ3QS). Дэлгэц тод, ажиллагаа хэвийн (бодит төлөвийг зураг дээрээс үзнэ үү). 30-pin USB кабель дагалдана.',
        frontImg: '/ipods/nano-4-blue-8gb-b-front.webp',
        backImg: '/ipods/nano-4-blue-8gb-b-back.webp',
        badgeTone: 'blue',
    },
    {
        id: 'nano-4-blue-8gb',
        name: 'iPod Nano 4th Gen',
        subtitle: '8GB · Цэнхэр (Electric Blue)',
        category: 'nano',
        capacity: '8GB',
        color: 'Цэнхэр (Electric Blue)',
        colorHex: '#2542b8',
        price: 180000,
        soldOut: true,
        year: '2008',
        dac: 'Cirrus Logic CS42L58',
        tag: 'Зарагдсан · Sold Out',
        includesCable: true,
        condition: 'Борлуулагдсан (Sold Out)',
        description:
            'Гүн цэнхэр өнгийн аноджуулсан хөнгөн цагаан их биетэй 8GB Nano 4 (A1285). Дэлгэц болон Click Wheel маш цэвэрхэн, өдөр тутам болон бэлтгэлд авч явахад хамгийн тохиромжтой.',
        frontImg: '/ipods/nano-4-blue-front.webp',
        backImg: '/ipods/nano-4-blue-back.webp',
        badgeTone: 'sold',
    },
    {
        id: 'nano-4-pink-4gb',
        name: 'iPod Nano 4th Gen',
        subtitle: '4GB · Ягаан (Magenta Pink)',
        category: 'nano',
        capacity: '4GB',
        color: 'Ягаан (Magenta Pink)',
        colorHex: '#d91b6b',
        price: 170000,
        soldOut: true,
        year: '2008',
        dac: 'Cirrus Logic CS42L58',
        tag: 'Зарагдсан · Sold Out',
        includesCable: true,
        condition: 'Борлуулагдсан (Sold Out)',
        description:
            'Тод ягаан өнгийн их биетэй 4GB iPod Nano 4 (A1285). Босоо 2.0 инчийн өнгөт дэлгэц маш тод бөгөөд цэнэг сайн барина. Хүлээлгэж өгөхийн өмнө цэвэрлэн бэлтгэж өгнө.',
        frontImg: '/ipods/nano-4-pink-front.webp',
        backImg: '/ipods/nano-4-pink-back.webp',
        badgeTone: 'sold',
    },
    {
        id: 'mini-1-blue-4gb',
        name: 'iPod Mini (1st Gen)',
        subtitle: '4GB · Мөсөн Цэнхэр (Ice Blue)',
        category: 'mini',
        capacity: '4GB',
        color: 'Цэнхэр (Ice Blue)',
        colorHex: '#6c97ab',
        price: 200000,
        year: '2004',
        dac: 'Wolfson WM8731L DAC',
        tag: 'Collector Icon · Wolfson',
        includesCable: true,
        condition: 'Бие цэвэрхэн · Гэрэлтдэг дэлгэц',
        description:
            '2004 оны iPod Mini 1-р үе! Бат бөх аноджуулсан хөнгөн цагаан гэр болон алдарт Wolfson WM8731L аналог дуугаралттай чип. Ретро дизайн сонирхогчдын сонгодог загвар.',
        frontImg: '/ipods/mini-1-blue-front.webp',
        backImg: '/ipods/mini-1-blue-back.webp',
        badgeTone: 'blue',
    },
    {
        id: 'mini-1-pink-4gb',
        name: 'iPod Mini (1st Gen)',
        subtitle: '4GB · Ягаан (Pink)',
        category: 'mini',
        capacity: '4GB',
        color: 'Ягаан (Rose Pink)',
        colorHex: '#b38297',
        price: 200000,
        year: '2004',
        dac: 'Wolfson WM8731L DAC',
        tag: 'Collector Icon · Wolfson',
        includesCable: true,
        condition: 'Дэлгэц тод · Хэвийн ажиллагаатай',
        description:
            'Ягаан өнгийн аноджуулсан хөнгөн цагаан их биетэй 2004 оны iPod Mini (4GB). Алдарт Wolfson WM8731L аналог дуугаралттай, хэвийн ажиллагаатай.',
        frontImg: '/ipods/mini-1-pink-front.webp',
        backImg: '/ipods/mini-1-pink-back.webp',
        badgeTone: 'pink',
    },
    {
        id: 'nano-6-pink-8gb',
        name: 'iPod Nano 6th Gen',
        subtitle: '8GB · Ягаан (Pink)',
        category: 'nano',
        capacity: '8GB',
        color: 'Ягаан (Pink)',
        colorHex: '#c95c84',
        price: 300000,
        soldOut: true,
        year: '2010',
        dac: 'Cirrus Logic DAC',
        tag: 'Зарагдсан · Sold Out',
        includesCable: true,
        condition: 'Борлуулагдсан (Sold Out)',
        description:
            '2010 оны дөрвөлжин мэдрэгч дэлгэцтэй, хавчаартай (clip) авсаархан 8GB iPod Nano 6 (A1366). Бэлтгэл, гүйлт болон өдөр тутам зүүхэд хамгийн тохиромжтой. 30-pin USB кабель дагалдана.',
        frontImg: '/ipods/nano-6-pink-8gb-front.webp',
        backImg: '/ipods/nano-6-pink-8gb-back.webp',
        badgeTone: 'sold',
    },
    {
        id: 'nano-6-blue-8gb',
        name: 'iPod Nano 6th Gen',
        subtitle: '8GB · Цэнхэр (Blue)',
        category: 'nano',
        capacity: '8GB',
        color: 'Цэнхэр (Blue)',
        colorHex: '#5a7fa6',
        price: 300000,
        year: '2010',
        dac: 'Cirrus Logic DAC',
        tag: 'Touch Screen · Clip',
        includesCable: true,
        condition: 'Цэвэрхэн · Дэлгэц тод',
        description:
            'Цэнхэр өнгийн аноджуулсан хөнгөн цагаан их биетэй, мэдрэгч дэлгэц болон хавчаартай (clip) 8GB iPod Nano 6 (A1366). Хөнгөн, авсаархан. 30-pin USB кабель дагалдана.',
        frontImg: '/ipods/nano-6-blue-8gb-front.webp',
        backImg: '/ipods/nano-6-blue-8gb-back.webp',
        badgeTone: 'blue',
    },
    {
        id: 'nano-2-silver-2gb-b',
        name: 'iPod Nano 2nd Gen (#2)',
        subtitle: '2GB · Мөнгөлөг (Silver)',
        category: 'nano',
        capacity: '2GB',
        color: 'Мөнгөлөг (Silver)',
        colorHex: '#c8cacd',
        price: 150000,
        year: '2006',
        dac: 'Wolfson WM8975 DAC',
        tag: 'Бэлэн · Wolfson DAC',
        includesCable: true,
        condition: 'Дэлгэц цэвэр · Хэвийн ажиллагаатай',
        description:
            'Мөнгөлөг хөнгөн цагаан их биетэй 2006 оны iPod Nano 2 (A1199, 2GB). Wolfson WM8975 аудио чиптэй, цэс болон дэлгэц хэвийн.',
        frontImg: '/ipods/nano-2-silver-2gb-b-front.webp',
        backImg: '/ipods/nano-2-silver-2gb-b-back.webp',
        badgeTone: 'slate',
    },
    {
        id: 'nano-2-silver-2gb',
        name: 'iPod Nano 2nd Gen',
        subtitle: '2GB · Мөнгөлөг (Silver)',
        category: 'nano',
        capacity: '2GB',
        color: 'Мөнгөлөг (Silver)',
        colorHex: '#c8cacd',
        price: 120000,
        soldOut: true,
        year: '2006',
        dac: 'Wolfson WM8975 DAC',
        tag: 'Зарагдсан · Sold Out',
        includesCable: true,
        condition: 'Борлуулагдсан (Sold Out)',
        description:
            'Мөнгөлөг хөнгөн цагаан их биетэй 2006 оны iPod Nano 2 (A1199). Wolfson WM8975 чиптэй тул жижигхэн хэрнээ гайхалтай дулаан дуугаралт гаргана. Хамгийн боломжийн үнэтэй iPod.',
        frontImg: '/ipods/nano-2-silver-front.webp',
        backImg: '/ipods/nano-2-silver-back.webp',
        badgeTone: 'sold',
    },
    {
        id: 'classic-5-white-sold',
        name: 'iPod Classic 5th Gen',
        subtitle: 'Цагаан · Оригинал хайрцагтай',
        category: 'classic',
        capacity: '5th Gen',
        color: 'Цагаан (Classic White)',
        colorHex: '#f5f5f7',
        price: null,
        soldOut: true,
        year: '2005–2006',
        dac: 'Wolfson WM8758 DAC',
        tag: 'Зарагдсан · Sold Out',
        includesCable: true,
        condition: 'Борлуулагдсан (Sold Out)',
        description:
            'Домогт Wolfson WM8758 аудио чип болон өнгөт видео дэлгэцтэй 5-р үеийн iPod Classic (оригинал хайрцагтай). Энэ загвар борлуулагдсан тул захиалах боломжгүй.',
        frontImg: '/ipods/classic-5-white-sold.webp',
        backImg: '/ipods/classic-5-white-2.webp',
        frontLabel: 'Зураг 1',
        backLabel: 'Зураг 2',
        badgeTone: 'sold',
    },
];

const CATEGORY_DEFS = [
    { id: 'all', label: 'Бүгд' },
    { id: 'classic', label: 'iPod Classic' },
    { id: 'nano', label: 'iPod Nano' },
    { id: 'mini', label: 'iPod Mini' },
];

const MUSIC_TIERS = [
    {
        id: 'none',
        title: 'Дуу хуулуулахгүй',
        subtitle: 'Үндсэн хоосон / сток төлөвт нь авна',
        pricePerSong: 0,
    },
    {
        id: 'standard',
        title: 'Стандарт (MP3 / AAC)',
        subtitle: 'Өндөр чанартай 256–320kbps формат',
        pricePerSong: 100,
    },
    {
        id: 'lossless',
        title: 'Lossless Hi-Fi (ALAC / FLAC)',
        subtitle: 'CD чанартай жинхэнэ дуугаралт',
        pricePerSong: 200,
    },
];

const BANK_ACCOUNTS = [
    { id: 'khan', bank: 'Хаан Банк (Чулуунбаатар)', number: 'MN13000500 5111 573 367' },
    { id: 'mbank', bank: 'М Банк (Чулуунбаатар)', number: 'MN53003900 8000 9696 99' },
];

const SONG_PRESETS = [50, 100, 200, 500];
const DELIVERY_FEE = 10000;
const FIREWIRE_PRICE = 20000;

const getBadgeClasses = (tone) => {
    if (tone === 'sold') return 'bg-red-600 text-white border-red-700 shadow-sm';
    if (tone === 'reserved') return 'bg-amber-500 text-white border-amber-600 shadow-sm';
    if (tone === 'blue') return 'bg-[#0071e3]/10 text-[#0066cc] border-[#0071e3]/20';
    if (tone === 'pink') return 'bg-rose-500/10 text-rose-700 border-rose-500/20';
    if (tone === 'amber') return 'bg-amber-500/10 text-amber-800 border-amber-500/25';
    return 'bg-neutral-900/5 text-neutral-700 border-neutral-900/10';
};

const getCableLabel = (includesCable, compact = false) => {
    if (includesCable) {
        return compact ? '🔌 USB кабель дагалдана' : 'USB 30-pin кабель дагалдана';
    }
    return compact
        ? '⚡ Залгуургүй (12V FW +20,000 ₮)'
        : 'Залгуургүй (12V FireWire тусдаа 20,000 ₮)';
};

export function IpodStorePage() {
    const [activeCategory, setActiveCategory] = useState('all');
    const [onlyAvailable, setOnlyAvailable] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOrder, setSortOrder] = useState('default');
    const [cardSide, setCardSide] = useState({}); // { [id]: 'front' | 'back' }
    const [selectedIds, setSelectedIds] = useState([]);
    const [activeProduct, setActiveProduct] = useState(null);
    const [modalSide, setModalSide] = useState('front');
    const modalTouchRef = useRef({ x: 0, y: 0 });

    const stepModalSide = useCallback(
        (delta) => {
            if (!activeProduct) return;
            const sides = ['front'];
            if (activeProduct.backImg) sides.push('back');
            if (activeProduct.extraImg) sides.push('extra');
            if (sides.length <= 1) return;
            setModalSide((cur) => {
                const idx = Math.max(0, sides.indexOf(cur));
                return sides[(idx + delta + sides.length) % sides.length];
            });
        },
        [activeProduct]
    );

    // Music & FireWire add-on state
    const [musicTier, setMusicTier] = useState('none');
    const [songCount, setSongCount] = useState(100);
    const [addFirewire, setAddFirewire] = useState(false);

    // Checkout form state
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [deliveryType, setDeliveryType] = useState('pickup'); // pickup | delivery
    const [notes, setNotes] = useState('');
    const [status, setStatus] = useState('idle'); // idle | loading | success | error
    const [copiedKey, setCopiedKey] = useState(null);

    // Live Google Sheets inventory status & price override
    const [liveStatuses, setLiveStatuses] = useState({});
    const [livePrices, setLivePrices] = useState({});
    const [orderSnapshot, setOrderSnapshot] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');

    const refreshStatuses = useCallback(async () => {
        try {
            const res = await fetch(`${SHEETS_API_URL}?t=${Date.now()}`, { cache: 'no-store' });
            const data = await res.json();
            if (data && data.ok) {
                if (data.statuses && typeof data.statuses === 'object') {
                    setLiveStatuses(data.statuses);
                    setSelectedIds((prev) =>
                        prev.filter((id) => {
                            const st = data.statuses[id];
                            return !st || st === 'available';
                        })
                    );
                }
                if (data.prices && typeof data.prices === 'object') {
                    setLivePrices(data.prices);
                }
            }
        } catch (err) {
            console.warn('Could not load live Sheet statuses/prices, using defaults:', err);
        }
    }, []);

    useEffect(() => {
        refreshStatuses();
    }, [refreshStatuses]);

    const [openCareItems, setOpenCareItems] = useState({});
    const [workshopSimModel, setWorkshopSimModel] = useState('classic');
    const [workshopMiniColor, setWorkshopMiniColor] = useState('pink');
    const [heroFinish, setHeroFinish] = useState('black');

    const toggleCareItem = (id) => {
        setOpenCareItems((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    useEffect(() => {
        const prevTitle = document.title;
        const prevHtmlBg = document.documentElement.style.backgroundColor;
        const prevBodyBg = document.body.style.backgroundColor;
        document.title = 'iPod Mongolia';
        document.documentElement.style.backgroundColor = '#f5f5f7';
        document.body.style.backgroundColor = '#f5f5f7';
        return () => {
            document.title = prevTitle;
            document.documentElement.style.backgroundColor = prevHtmlBg;
            document.body.style.backgroundColor = prevBodyBg;
        };
    }, []);

    const products = useMemo(
        () =>
            IPOD_PRODUCTS.map((p) => {
                const remote = lookupByProduct(liveStatuses, p);
                const remotePrice = Number(lookupByProduct(livePrices, p));
                const resolvedPrice =
                    Number.isFinite(remotePrice) && remotePrice > 0 ? remotePrice : p.price;
                const stockStatus =
                    remote === 'sold' || remote === 'reserved' || remote === 'available'
                        ? remote
                        : p.soldOut
                            ? 'sold'
                            : 'available';
                if (stockStatus === 'sold') {
                    return {
                        ...p,
                        price: resolvedPrice,
                        stockStatus,
                        soldOut: true,
                        reserved: false,
                        tag: 'Зарагдсан · Sold Out',
                        condition: 'Борлуулагдсан (Sold Out)',
                        badgeTone: 'sold',
                    };
                }
                if (stockStatus === 'reserved') {
                    return {
                        ...p,
                        price: resolvedPrice,
                        stockStatus,
                        soldOut: false,
                        reserved: true,
                        tag: 'Захиалгатай · Reserved',
                        badgeTone: 'reserved',
                    };
                }
                return {
                    ...p,
                    price: resolvedPrice,
                    stockStatus,
                    soldOut: false,
                    reserved: false,
                };
            }),
        [liveStatuses, livePrices]
    );

    useEffect(() => {
        if (!activeProduct) return undefined;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const sides = ['front'];
        if (activeProduct.backImg) sides.push('back');
        if (activeProduct.extraImg) sides.push('extra');

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setActiveProduct(null);
            } else if (sides.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
                e.preventDefault();
                setModalSide((cur) => {
                    const idx = Math.max(0, sides.indexOf(cur));
                    const nextIdx = e.key === 'ArrowRight'
                        ? (idx + 1) % sides.length
                        : (idx - 1 + sides.length) % sides.length;
                    return sides[nextIdx];
                });
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [activeProduct]);

    const categories = useMemo(() => {
        const pool = onlyAvailable
            ? products.filter((p) => p.stockStatus === 'available')
            : products;
        return CATEGORY_DEFS.map((cat) => ({
            ...cat,
            count:
                cat.id === 'all'
                    ? pool.length
                    : pool.filter((p) => p.category === cat.id).length,
        }));
    }, [products, onlyAvailable]);

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const list = products.filter((p) => {
            if (activeCategory !== 'all' && p.category !== activeCategory) return false;
            if (onlyAvailable && p.stockStatus !== 'available') return false;
            if (!q) return true;
            const searchable = [
                p.name,
                p.subtitle,
                p.color,
                p.capacity,
                p.dac,
                p.condition,
                p.tag,
                p.description,
                p.year,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return searchable.includes(q);
        });

        const rankOf = (st) => (st === 'available' ? 0 : st === 'reserved' ? 1 : 2);
        list.sort((a, b) => {
            const rankDiff = rankOf(a.stockStatus) - rankOf(b.stockStatus);
            if (rankDiff !== 0) return rankDiff;
            if (sortOrder === 'price-asc') return (a.price ?? 0) - (b.price ?? 0);
            if (sortOrder === 'price-desc') return (b.price ?? 0) - (a.price ?? 0);
            return 0;
        });

        return list;
    }, [products, activeCategory, onlyAvailable, searchQuery, sortOrder]);

    const selectedProducts = useMemo(
        () => products.filter((p) => selectedIds.includes(p.id) && p.stockStatus === 'available'),
        [products, selectedIds]
    );

    const ipodsSubtotal = useMemo(
        () => selectedProducts.reduce((sum, p) => sum + (p.price || 0), 0),
        [selectedProducts]
    );

    const activeMusicTier = MUSIC_TIERS.find((t) => t.id === musicTier) || MUSIC_TIERS[0];
    const normalizedSongs = musicTier === 'none' ? 0 : Math.max(0, Number(songCount) || 0);
    const musicSubtotal = normalizedSongs * activeMusicTier.pricePerSong;
    const hasThirdGenSelected = selectedProducts.some((p) => !p.includesCable);
    const firewireFee = hasThirdGenSelected && addFirewire ? FIREWIRE_PRICE : 0;
    const deliveryFee = deliveryType === 'delivery' ? DELIVERY_FEE : 0;
    const grandTotal = ipodsSubtotal + musicSubtotal + firewireFee + deliveryFee;

    const toggleSelectProduct = (id) => {
        const target = products.find((p) => p.id === id);
        if (!target || target.stockStatus !== 'available') return;
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const selectAndScrollToCheckout = (id) => {
        const target = products.find((p) => p.id === id);
        if (!target || target.stockStatus !== 'available') return;
        setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setActiveProduct(null);
        setTimeout(() => {
            const el = document.getElementById('checkout-section');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
    };

    const toggleCardSide = (id, side) => {
        setCardSide((prev) => ({ ...prev, [id]: side }));
    };

    const handleCopyText = async (key, text) => {
        try {
            await navigator.clipboard.writeText(String(text));
            setCopiedKey(key);
            setTimeout(() => setCopiedKey(null), 1800);
        } catch {
            // Ignore clipboard errors on restricted browsers
        }
    };

    const buildOrderSummaryText = () => {
        const lines = selectedProducts.map(
            (p) => `- ${p.name} (${p.capacity}, ${p.color}) [${getCableLabel(p.includesCable)}] — ${p.price.toLocaleString()} ₮`
        );
        if (musicTier !== 'none') {
            lines.push(
                `- Дуу хуулах: ${activeMusicTier.title} (~${normalizedSongs} дуу × ${activeMusicTier.pricePerSong} ₮ = ${musicSubtotal.toLocaleString()} ₮)`
            );
        }
        if (firewireFee > 0) {
            lines.push(`- 12V FireWire цэнэглэгч (3rd Gen): +${FIREWIRE_PRICE.toLocaleString()} ₮`);
        }
        if (deliveryType === 'delivery') {
            lines.push(`- Хүргэлт (УБ): +${DELIVERY_FEE.toLocaleString()} ₮`);
        }
        return lines.join('\n');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (selectedProducts.length === 0) {
            alert('Та худалдан авах iPod-оо эхлээд сонгоно уу.');
            const catalogEl = document.getElementById('catalog-section');
            if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
            return;
        }
        if (!name.trim() || !phone.trim()) {
            alert('Нэр болон утасны дугаараа оруулна уу.');
            return;
        }

        setStatus('loading');
        setErrorMessage('');

        const summaryText = buildOrderSummaryText();
        const deliveryLabel =
            deliveryType === 'pickup'
                ? 'Өөрөө ирж шалгаад авна (УБ — 0 ₮)'
                : `Хүргэлтээр авах (УБ — +${DELIVERY_FEE.toLocaleString()} ₮)`;
        const totalFormatted = `${grandTotal.toLocaleString()} ₮`;

        const payload = {
            name: name.trim(),
            phone: phone.trim(),
            delivery: deliveryLabel,
            productIds: selectedProducts.map((p) => p.id),
            summary: summaryText,
            totalNum: grandTotal,
            total: totalFormatted,
            notes: notes.trim() || 'Байхгүй',
        };

        try {
            const response = await fetch(SHEETS_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8',
                },
                body: JSON.stringify(payload),
            });
            const result = await response.json();
            if (response.ok && result.ok) {
                setOrderSnapshot({
                    name: payload.name,
                    phone: payload.phone,
                    deliveryType,
                    summaryText,
                    grandTotal,
                    appliedStatus: result.appliedStatus || 'reserved',
                });
                if (result.statuses && typeof result.statuses === 'object') {
                    setLiveStatuses((prev) => ({ ...prev, ...result.statuses }));
                }
                setSelectedIds([]);
                setStatus('success');
            } else if (result && result.error === 'already_taken') {
                setErrorMessage(
                    'Уучлаарай, сонгосон iPod дөнгөж сая өөр хүнд захиалагдсан эсвэл зарагдсан байна. Өөр загвар сонгоно уу.'
                );
                await refreshStatuses();
                setStatus('error');
            } else {
                console.error('Sheets API rejected submission:', result);
                setErrorMessage('Алдаа гарлаа. Та утас (60421111), info@ipodmongolia.store эсвэл Facebook хуудсаар шууд холбогдоно уу.');
                setStatus('error');
            }
        } catch (error) {
            console.error('Error submitting store order:', error);
            setErrorMessage('Холболтын алдаа гарлаа. Та утас (60421111), info@ipodmongolia.store эсвэл Facebook хуудсаар шууд холбогдоно уу.');
            setStatus('error');
        }
    };

    return (
        <div
            className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] selection:bg-[#0071e3] selection:text-white pb-24"
            style={{ fontFamily: '"Manrope", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif' }}
        >
            {/* Classic Apple Frosted Silver Header */}
            <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-[#d2d2d7]/80">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                        {!isIpodDedicatedSite() && (
                            <Link
                                to="/"
                                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] border border-[#d2d2d7] text-[#1d1d1f] transition-colors shrink-0"
                                title="Нүүр хуудас руу буцах"
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M19 12H5M5 12L12 19M5 12L12 5" />
                                </svg>
                            </Link>
                        )}
                        <div className="flex items-center gap-2">
                            <img
                                src="/ipods/ipod-mongolia-logo-clean.png"
                                alt="iPod Mongolia"
                                className="h-9 sm:h-10 w-auto mix-blend-multiply shrink-0"
                            />
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-tight bg-[#f5f5f7] text-[#6e6e73] border border-[#d2d2d7] whitespace-nowrap">
                                Store
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <Link
                            to="/ipod"
                            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold text-[#1d1d1f] bg-gradient-to-b from-white to-[#e8e8ed] hover:to-[#dcdce2] border border-[#c7c7cc] shadow-[0_1px_2px_rgba(0,0,0,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all"
                        >
                            <span className="hidden md:inline">Өөрийн iPod-г сайжруулах</span>
                            <span className="md:hidden">Custom Засвар</span>
                            <span aria-hidden="true">→</span>
                        </Link>

                        <button
                            type="button"
                            onClick={() => {
                                const targetId =
                                    selectedProducts.length > 0 || status === 'success'
                                        ? 'checkout-section'
                                        : 'catalog-section';
                                const el = document.getElementById(targetId);
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold text-white bg-gradient-to-b from-[#2c8ff8] to-[#0071e3] hover:from-[#3698ff] hover:to-[#0066cc] border border-[#0062c4] shadow-[0_2px_6px_rgba(0,113,227,0.28),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all cursor-pointer"
                        >
                            <span>Сагс</span>
                            <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[11px] font-mono leading-none">
                                {selectedIds.length}
                            </span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Unified Seamless Apple-Style Hero */}
            <section className="relative bg-white border-b border-[#e5e5ea] overflow-hidden">
                {/* Subtle Studio Halo Backdrop */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[340px]"
                    style={{
                        background:
                            'radial-gradient(ellipse 68% 58% at 50% 0%, rgba(0, 113, 227, 0.055) 0%, rgba(99, 102, 241, 0.025) 45%, transparent 78%)',
                    }}
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-8 h-[320px]"
                    style={{
                        background:
                            'radial-gradient(ellipse 58% 60% at 50% 58%, rgba(226, 232, 240, 0.45) 0%, rgba(241, 245, 249, 0.2) 48%, transparent 76%)',
                    }}
                />

                <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-5 sm:pt-8 sm:pb-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8">
                        {/* Left Column: Brand Headline, CTAs & Classic 7 Finish Switcher */}
                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                            className="relative z-10 lg:col-span-7 text-center lg:text-left space-y-3 sm:space-y-4"
                        >
                            <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold tracking-[-0.04em] bg-gradient-to-b from-[#1d1d1f] via-[#1d1d1f] to-[#4a4a50] bg-clip-text text-transparent leading-[1.15] pb-1 -mb-1">
                                iPod Mongolia
                            </h1>

                            <p className="text-sm sm:text-[16px] text-[#6e6e73] max-w-xl mx-auto lg:mx-0 leading-relaxed">
                                Ажиллагаа шалгагдсан оригинал{' '}
                                <strong className="text-[#1d1d1f] font-semibold">iPod Classic</strong>,{' '}
                                <strong className="text-[#1d1d1f] font-semibold">Mini</strong>,{' '}
                                <strong className="text-[#1d1d1f] font-semibold">Nano</strong> загварууд болон SD карт, батарей солих Custom Modding.
                            </p>

                            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const el = document.getElementById('catalog-section');
                                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                                    }}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-b from-[#2b2b2f] to-[#111113] hover:from-[#38383d] hover:to-[#18181b] border border-[#1d1d1f] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
                                >
                                    <span>Бэлэн загварууд</span>
                                    <span aria-hidden="true">↓</span>
                                </button>
                                <Link
                                    to="/ipod"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-[#1d1d1f] bg-gradient-to-b from-white to-[#f2f2f7] hover:to-[#e8e8ed] border border-[#d2d2d7] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all"
                                >
                                    <span>Custom Modding</span>
                                    <span aria-hidden="true">→</span>
                                </Link>
                            </div>

                            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
                                <span className="text-[11px] font-mono text-[#6e6e73] uppercase tracking-wider">
                                    Classic 7:
                                </span>
                                {[
                                    { id: 'black', label: 'Black', dot: '#1d1d1f' },
                                    { id: 'silver', label: 'Silver', dot: '#d4d4d8' },
                                ].map((f) => (
                                    <button
                                        key={f.id}
                                        type="button"
                                        onClick={() => setHeroFinish(f.id)}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono border transition-all cursor-pointer ${
                                            heroFinish === f.id
                                                ? 'bg-[#1d1d1f] text-white border-[#1d1d1f] font-semibold'
                                                : 'bg-white text-[#424245] border-[#d2d2d7] hover:border-[#86868b]'
                                        }`}
                                    >
                                        <span
                                            className="w-2.5 h-2.5 rounded-full border border-black/20"
                                            style={{ backgroundColor: f.dot }}
                                        />
                                        <span>{f.label}</span>
                                    </button>
                                ))}
                                <Link
                                    to="/demo"
                                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold text-[#0066cc] bg-[#0071e3]/8 hover:bg-[#0071e3]/15 border border-[#0071e3]/20 transition-colors"
                                >
                                    <span>Бүх загварыг турших</span>
                                    <span aria-hidden="true">→</span>
                                </Link>
                            </div>
                        </motion.div>

                        {/* Right Column: Live Interactive iPod Classic 7 Emulator */}
                        <motion.div
                            initial={{ opacity: 0, y: 16, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:col-span-5 flex flex-col items-center emu-hero-light"
                        >
                            <IpodEmulatorPage
                                embedded
                                compact
                                active
                                finish={heroFinish}
                            />
                        </motion.div>
                    </div>

                    {/* Refined Bento Micro-Pill Trust Strip */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                        className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#f5f5f7]/80 border border-[#e5e5ea]/90"
                    >
                        <div className="flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2 rounded-xl bg-white/85 border border-[#e5e5ea]/70 shadow-[0_1px_2px_rgba(0,0,0,0.02)] text-xs">
                            <span className="w-6 h-6 rounded-lg bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center shrink-0 text-[#1d1d1f]">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 22v-5" />
                                    <path d="M9 8V2" />
                                    <path d="M15 8V2" />
                                    <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
                                </svg>
                            </span>
                            <span className="truncate">
                                <strong className="font-semibold text-[#1d1d1f]">USB кабель дагалдана</strong>{' '}
                                <span className="text-[#6e6e73] text-[11px]">(3rd Gen бусад)</span>
                            </span>
                        </div>

                        <div className="flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2 rounded-xl bg-white/85 border border-[#e5e5ea]/70 shadow-[0_1px_2px_rgba(0,0,0,0.02)] text-xs">
                            <span className="w-6 h-6 rounded-lg bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center shrink-0 text-[#1d1d1f]">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M9 18V5l12-2v13" />
                                    <circle cx="6" cy="18" r="3" />
                                    <circle cx="18" cy="16" r="3" />
                                </svg>
                            </span>
                            <span className="truncate">
                                <strong className="font-semibold text-[#1d1d1f]">Дуу хуулах: 100–200 ₮</strong>{' '}
                                <span className="text-[#6e6e73] text-[11px]">(MP3 / ALAC)</span>
                            </span>
                        </div>

                        <div className="flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2 rounded-xl bg-white/85 border border-[#e5e5ea]/70 shadow-[0_1px_2px_rgba(0,0,0,0.02)] text-xs">
                            <span className="w-6 h-6 rounded-lg bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center shrink-0 text-emerald-600">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6 9 17l-5-5" />
                                </svg>
                            </span>
                            <span className="truncate">
                                <strong className="font-semibold text-[#1d1d1f]">Бодит зураг · Шалгагдсан</strong>{' '}
                                <span className="text-[#6e6e73] text-[11px]">(Урд, ар бүрэн)</span>
                            </span>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Main Catalog Section */}
            <main id="catalog-section" className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 space-y-6">
                {/* Filter, Search & Sort Bar */}
                <div className="space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {categories.map((cat) => {
                                const active = activeCategory === cat.id;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setActiveCategory(cat.id)}
                                        className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                                            active
                                                ? 'bg-[#1d1d1f] text-white shadow-sm'
                                                : 'bg-white text-[#424245] border border-[#d2d2d7] hover:border-[#86868b] hover:text-[#1d1d1f]'
                                        }`}
                                    >
                                        <span>{cat.label}</span>
                                        <span
                                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                                                active ? 'bg-white/20 text-white' : 'bg-[#f5f5f7] text-[#6e6e73]'
                                            }`}
                                        >
                                            {cat.count}
                                        </span>
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                onClick={() => setOnlyAvailable((prev) => !prev)}
                                aria-pressed={onlyAvailable}
                                className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border whitespace-nowrap ${
                                    onlyAvailable
                                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                        : 'bg-white text-[#1d1d1f] border-[#d2d2d7] hover:border-emerald-500'
                                }`}
                            >
                                <span
                                    className={`w-2 h-2 rounded-full ${
                                        onlyAvailable ? 'bg-white' : 'bg-emerald-500'
                                    }`}
                                />
                                <span>Зөвхөн бэлэн</span>
                            </button>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                            <div className="relative flex-1 sm:w-48 xl:w-56">
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b] pointer-events-none"
                                >
                                    <circle cx="11" cy="11" r="8" />
                                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                </svg>
                                <input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Хайх (Wolfson, 60GB, Nano...)"
                                    aria-label="iPod хайх"
                                    className="w-full bg-white border border-[#d2d2d7] focus:border-[#0071e3] focus:outline-none rounded-full pl-9 pr-8 py-1.5 text-xs text-[#1d1d1f] placeholder:text-[#86868b] transition-colors"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Хайлт цэвэрлэх"
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#6e6e73] hover:text-[#1d1d1f] text-[10px] flex items-center justify-center cursor-pointer"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                                <label htmlFor="sort-select" className="text-xs font-medium text-[#6e6e73]">
                                    Эрэмбэ:
                                </label>
                                <select
                                    id="sort-select"
                                    value={sortOrder}
                                    onChange={(e) => setSortOrder(e.target.value)}
                                    className="bg-white border border-[#d2d2d7] rounded-full px-3.5 py-1.5 text-xs font-medium text-[#1d1d1f] focus:outline-none focus:border-[#0071e3] cursor-pointer"
                                >
                                    <option value="default">Анхдагч (Бэлэн эхэнд)</option>
                                    <option value="price-asc">Үнэ: Багаас их рүү</option>
                                    <option value="price-desc">Үнэ: Ихээс бага руу</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Product Grid */}
                {filteredProducts.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-dashed border-[#c7c7cc] p-10 text-center space-y-3">
                        <div className="text-sm font-bold text-[#1d1d1f]">
                            Таны хайлтад тохирох iPod олдсонгүй
                        </div>
                        <p className="text-xs text-[#6e6e73]">
                            Хайлтын үг эсвэл ангилал, «Зөвхөн бэлэн» шүүлтүүрийг өөрчлөөд үзээрэй.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveCategory('all');
                                setOnlyAvailable(false);
                                setSearchQuery('');
                            }}
                            className="px-4 py-2 rounded-full bg-[#1d1d1f] hover:bg-neutral-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                            Бүх шүүлтүүр цэвэрлэх
                        </button>
                    </div>
                ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {filteredProducts.map((product) => {
                        const hasBack = Boolean(product.backImg);
                        const hasExtra = Boolean(product.extraImg);
                        const side = hasBack ? (cardSide[product.id] || 'front') : 'front';
                        const isSelected = selectedIds.includes(product.id);
                        const isSoldOut = Boolean(product.soldOut);
                        const isReserved = Boolean(product.reserved);
                        const isUnavailable = isSoldOut || isReserved;
                        const imgSrc =
                            side === 'extra' && hasExtra
                                ? product.extraImg
                                : side === 'back' && hasBack
                                    ? product.backImg
                                    : product.frontImg;

                        return (
                            <motion.article
                                layout
                                key={product.id}
                                className={`bg-white rounded-3xl border transition-all duration-300 flex flex-col overflow-hidden group ${
                                    isUnavailable
                                        ? 'border-[#e5e5ea] opacity-90 bg-[#fafafa]'
                                        : isSelected
                                            ? 'border-[#0071e3] ring-2 ring-[#0071e3]/20 shadow-[0_12px_32px_rgba(0,113,227,0.12)]'
                                            : 'border-[#e5e5ea] hover:border-[#c7c7cc] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_28px_rgba(0,0,0,0.07)]'
                                }`}
                            >
                                {/* Image Box */}
                                <div className="relative aspect-[3/4] bg-[#f5f5f7] overflow-hidden">
                                    <img
                                        src={imgSrc}
                                        alt={`${product.name} ${product.subtitle} (${side === 'front' ? 'Урд тал' : 'Ар тал'})`}
                                        loading="lazy"
                                        onClick={() => {
                                            setActiveProduct(product);
                                            setModalSide(side);
                                        }}
                                        className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 cursor-zoom-in ${
                                            isSoldOut ? 'grayscale-[30%] opacity-85' : isReserved ? 'opacity-90' : ''
                                        }`}
                                    />

                                    {/* Top-left Highlight Tag */}
                                    <span
                                        className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur-md ${getBadgeClasses(
                                            product.badgeTone
                                        )} ${isUnavailable ? 'uppercase tracking-wide' : 'bg-white/85'}`}
                                    >
                                        {product.tag}
                                    </span>

                                    {/* Prominent Sold Out / Reserved Banner */}
                                    {isUnavailable && (
                                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                                            <span
                                                className={`px-4 py-1.5 rounded-xl text-white text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] border border-white/30 shadow-lg -rotate-6 ${
                                                    isSoldOut ? 'bg-red-600/95' : 'bg-amber-500/95'
                                                }`}
                                            >
                                                {isSoldOut ? 'Зарагдсан' : 'Захиалгатай'}
                                            </span>
                                        </div>
                                    )}

                                    {/* Front / Back Switcher */}
                                    {hasBack && (
                                        <div
                                            className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex bg-white/90 backdrop-blur-md rounded-full p-0.5 border border-[#d2d2d7] shadow-sm"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => toggleCardSide(product.id, 'front')}
                                                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                                    side === 'front'
                                                        ? 'bg-[#1d1d1f] text-white'
                                                        : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                                                }`}
                                            >
                                                {product.frontLabel || 'Урд'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => toggleCardSide(product.id, 'back')}
                                                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                                    side === 'back'
                                                        ? 'bg-[#1d1d1f] text-white'
                                                        : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                                                }`}
                                            >
                                                {product.backLabel || 'Ар'}
                                            </button>
                                            {hasExtra && (
                                                <button
                                                    type="button"
                                                    onClick={() => toggleCardSide(product.id, 'extra')}
                                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                                        side === 'extra'
                                                            ? 'bg-[#1d1d1f] text-white'
                                                            : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                                                    }`}
                                                >
                                                    {product.extraLabel || 'Нэмэлт'}
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {/* Zoom indicator button */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveProduct(product);
                                            setModalSide(side);
                                        }}
                                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#d2d2d7] flex items-center justify-center text-[#424245] hover:text-[#1d1d1f] shadow-xs transition-all cursor-pointer"
                                        title="Томруулж харах"
                                    >
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="11" cy="11" r="8" />
                                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                            <line x1="11" y1="8" x2="11" y2="14" />
                                            <line x1="8" y1="11" x2="14" y2="11" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Card Content */}
                                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-mono font-semibold text-[#6e6e73] uppercase tracking-wide">
                                                {product.year} · {product.capacity}
                                            </span>
                                            <span
                                                className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                                                style={{ backgroundColor: product.colorHex }}
                                                title={product.color}
                                            />
                                        </div>

                                        <h2 className="text-lg font-bold text-[#1d1d1f] mt-1 leading-snug">
                                            {product.name}
                                        </h2>
                                        <p className="text-xs font-medium text-[#6e6e73] mt-0.5">
                                            {product.color}
                                        </p>

                                        <div className="mt-3 space-y-1.5 text-[11px] text-[#424245]">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[#0071e3]">●</span>
                                                <span className="font-mono font-medium">{product.dac}</span>
                                            </div>
                                            <div className="flex items-start gap-1.5">
                                                <span className={`${isSoldOut ? 'text-[#6e6e73]' : 'text-emerald-600'} mt-0.5`}>
                                                    {isSoldOut ? '•' : '✓'}
                                                </span>
                                                <span>{product.condition}</span>
                                            </div>
                                            {!isSoldOut && (
                                                <div
                                                    className={`flex items-center gap-1.5 ${
                                                        product.includesCable ? 'text-[#6e6e73]' : 'text-amber-700 font-medium'
                                                    }`}
                                                >
                                                    <span>{product.includesCable ? '🔌' : '⚡'}</span>
                                                    <span>{getCableLabel(product.includesCable)}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t border-[#f0f0f3]">
                                        <div className="flex items-baseline justify-between mb-3">
                                            <span className="text-[11px] text-[#6e6e73]">
                                                {isUnavailable ? 'Төлөв' : 'Үнэ'}
                                            </span>
                                            {isSoldOut ? (
                                                <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-extrabold uppercase tracking-wide font-mono">
                                                    Зарагдсан
                                                </span>
                                            ) : isReserved ? (
                                                <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-xs font-extrabold uppercase tracking-wide font-mono">
                                                    Захиалгатай
                                                </span>
                                            ) : (
                                                <span className="text-xl font-extrabold text-[#1d1d1f] font-mono tracking-tight">
                                                    {product.price.toLocaleString()} ₮
                                                </span>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActiveProduct(product);
                                                    setModalSide(side);
                                                }}
                                                className="px-3 py-2 rounded-xl text-xs font-semibold text-[#1d1d1f] bg-gradient-to-b from-white to-[#ececf0] hover:to-[#e0e0e6] border border-[#c7c7cc] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer"
                                            >
                                                Дэлгэрэнгүй
                                            </button>

                                            {isSoldOut ? (
                                                <button
                                                    type="button"
                                                    disabled
                                                    className="px-3 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 border border-red-200 cursor-not-allowed"
                                                >
                                                    Sold Out
                                                </button>
                                            ) : isReserved ? (
                                                <button
                                                    type="button"
                                                    disabled
                                                    className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 cursor-not-allowed"
                                                >
                                                    Захиалгатай
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => toggleSelectProduct(product.id)}
                                                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-700 shadow-xs'
                                                            : 'bg-gradient-to-b from-[#2c8ff8] to-[#0071e3] hover:from-[#3698ff] hover:to-[#0066cc] text-white border border-[#0062c4] shadow-[0_1px_4px_rgba(0,113,227,0.25),inset_0_1px_0_rgba(255,255,255,0.35)]'
                                                    }`}
                                                >
                                                    {isSelected ? 'Сонгосон ✓' : 'Сонгох'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.article>
                        );
                    })}
                </div>
                )}

                {/* Checkout & Music Add-on Section (shown only after selecting an iPod or submitting) */}
                <AnimatePresence>
                    {(selectedProducts.length > 0 || status === 'success') && (
                        <motion.section
                            id="checkout-section"
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 12 }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            className="pt-8 scroll-mt-20"
                        >
                            <div className="bg-white rounded-3xl border border-[#d2d2d7]/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] overflow-hidden">
                        <div className="bg-gradient-to-b from-[#fafafa] to-[#f2f2f5] border-b border-[#e5e5ea] px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <span className="text-[11px] font-mono uppercase tracking-widest text-[#0071e3] font-semibold">
                                    Order &amp; Checkout
                                </span>
                                <h2 className="text-xl sm:text-2xl font-bold text-[#1d1d1f] mt-0.5">
                                    Захиалга баталгаажуулах
                                </h2>
                            </div>
                            {selectedProducts.length > 0 && (
                                <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-[#0071e3]/10 text-[#0066cc] border border-[#0071e3]/20 w-fit">
                                    {selectedProducts.length} ширхэг iPod сонгогдлоо
                                </span>
                            )}
                        </div>

                        <div className="p-6 sm:p-8">
                            {status === 'success' ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.97 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="max-w-lg mx-auto py-8 text-center space-y-5"
                                >
                                    <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center text-3xl mx-auto">
                                        ✓
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-bold text-[#1d1d1f]">
                                            Захиалга бүртгэгдлээ — Төлбөр хийж баталгаажуулна уу
                                        </h3>
                                        <p className="text-sm text-[#6e6e73] mt-2 leading-relaxed">
                                            Дараах данс руу гүйлгээ хийж байж таны захиалга баталгаажна.
                                            Гүйлгээний утга дээр нэр болон утасны дугаараа (
                                            <strong className="text-[#1d1d1f]">{orderSnapshot?.phone || phone}</strong>) бичнэ үү.
                                        </p>
                                    </div>

                                    <div className="bg-[#f5f5f7] border border-[#e5e5ea] rounded-2xl p-5 text-left text-xs space-y-2">
                                        <div className="font-mono uppercase text-[10px] text-[#6e6e73]">
                                            Захиалгын хураангуй
                                        </div>
                                        <p>
                                            <strong>Захиалагч:</strong> {orderSnapshot?.name || name} ({orderSnapshot?.phone || phone})
                                        </p>
                                        <p>
                                            <strong>Хүлээн авах:</strong>{' '}
                                            {(orderSnapshot?.deliveryType || deliveryType) === 'pickup'
                                                ? 'Өөрөө ирж авна (0 ₮)'
                                                : `Хүргэлтээр авна (+${DELIVERY_FEE.toLocaleString()} ₮)`}
                                        </p>
                                        <div className="pt-2 border-t border-[#e5e5ea] whitespace-pre-line text-[#424245] leading-relaxed">
                                            {orderSnapshot?.summaryText || buildOrderSummaryText()}
                                        </div>
                                        <div className="pt-2 border-t border-[#e5e5ea] flex items-center justify-between gap-2">
                                            <div className="text-sm font-bold text-[#1d1d1f]">
                                                Шилжүүлэх дүн: {(orderSnapshot?.grandTotal ?? grandTotal).toLocaleString()} ₮
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleCopyText('amount', orderSnapshot?.grandTotal ?? grandTotal)
                                                }
                                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#e8e8ed] border border-[#d2d2d7] text-[10px] font-semibold text-[#1d1d1f] transition-colors cursor-pointer shrink-0"
                                            >
                                                {copiedKey === 'amount' ? 'Хууллаа ✓' : 'Дүн хуулах'}
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#424245]">
                                            <span className="truncate">
                                                Гүйлгээний утга:{' '}
                                                <strong className="font-mono text-[#1d1d1f]">
                                                    {(orderSnapshot?.name || name).trim()} {(orderSnapshot?.phone || phone).trim()}
                                                </strong>
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleCopyText(
                                                        'memo',
                                                        `${(orderSnapshot?.name || name).trim()} ${(orderSnapshot?.phone || phone).trim()}`
                                                    )
                                                }
                                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#e8e8ed] border border-[#d2d2d7] text-[10px] font-semibold text-[#1d1d1f] transition-colors cursor-pointer shrink-0"
                                            >
                                                {copiedKey === 'memo' ? 'Хууллаа ✓' : 'Утга хуулах'}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="bg-white border border-[#d2d2d7] rounded-2xl p-5 text-left space-y-3 shadow-xs">
                                        <div className="flex items-center justify-between gap-2">
                                            <h4 className="text-xs font-bold text-[#1d1d1f]">
                                                Шилжүүлэг хийх дансууд
                                            </h4>
                                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                                Гүйлгээ хийснээр баталгаажна
                                            </span>
                                        </div>
                                        <div className="space-y-2">
                                            {BANK_ACCOUNTS.map((acc) => (
                                                <div
                                                    key={acc.id}
                                                    className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-between gap-2"
                                                >
                                                    <div>
                                                        <div className="text-[10px] font-medium text-[#6e6e73]">
                                                            {acc.bank}
                                                        </div>
                                                        <div className="text-xs sm:text-sm font-mono font-bold text-[#1d1d1f] mt-0.5">
                                                            {acc.number}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleCopyText(acc.id, acc.number.replace(/\s+/g, ''))
                                                        }
                                                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#e8e8ed] border border-[#d2d2d7] text-[11px] font-semibold text-[#1d1d1f] transition-colors cursor-pointer shrink-0"
                                                    >
                                                        {copiedKey === acc.id ? 'Хууллаа ✓' : 'Хуулах'}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                        <p className="text-[11px] text-[#6e6e73] leading-relaxed">
                                            Шилжүүлэг хийсний дараа шаардлагатай бол{' '}
                                            <a href="tel:60421111" className="font-semibold text-[#1d1d1f] underline">
                                                60421111
                                            </a>{' '}
                                            дугаар,{' '}
                                            <a href="mailto:info@ipodmongolia.store" className="font-semibold text-[#0066cc] underline">
                                                info@ipodmongolia.store
                                            </a>{' '}
                                            эсвэл{' '}
                                            <a
                                                href="https://facebook.com/iPodMongolia"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="font-semibold text-[#0066cc] underline"
                                            >
                                                iPod Mongolia Facebook
                                            </a>{' '}
                                            хуудсаар мэдэгдэнэ үү.
                                        </p>
                                    </div>

                                    <div className="bg-[#f5f5f7] border border-[#d2d2d7] rounded-2xl p-5 text-left space-y-3">
                                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#d2d2d7]">
                                            <span className="text-xs font-bold text-[#1d1d1f]">
                                                iPod хэрэглэгчийн санамж
                                            </span>
                                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#6e6e73]">
                                                Quick Start
                                            </span>
                                        </div>
                                        <ul className="space-y-1.5 text-[11px] text-[#3a3a3c] leading-relaxed list-disc pl-4 marker:text-[#1d1d1f]">
                                            <li>HDD-тэй загваруудыг унагаах, доргиох болон <strong className="text-[#1d1d1f]">MagSafe / хүчтэй соронзноос</strong> хол байлгана.</li>
                                            <li>Цэнэг <strong className="text-[#1d1d1f]">0% болгоод удааж болохгүй</strong> (батарей нурна) — хадгалах бол 50–70%.</li>
                                            <li><strong className="text-[#1d1d1f]">3rd Gen → 12V FireWire</strong>, бусад шинэ загвар → <strong className="text-[#1d1d1f]">5V USB</strong>.</li>
                                            <li>Өөр компьютер дээр «Sync» / «Restore» дарахгүй байх, салгахдаа заавал <strong className="text-[#1d1d1f]">Eject</strong> хийнэ.</li>
                                            <li>15–20 жилийн настай хуучин төхөөрөмж · <strong className="text-[#1d1d1f]">Чихэвч дагалдахгүй.</strong></li>
                                        </ul>
                                        <a
                                            href="/ipods/ipod-mongolia-care-guide.pdf"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#ececf0] border border-[#c7c7cc] text-[11px] font-semibold text-[#1d1d1f] transition-colors"
                                        >
                                            <span>Санамж PDF нээх / татах (A5)</span>
                                            <span aria-hidden="true">↗</span>
                                        </a>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStatus('idle');
                                            setSelectedIds([]);
                                            setMusicTier('none');
                                            setAddFirewire(false);
                                            setNotes('');
                                        }}
                                        className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#1d1d1f] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                                    >
                                        Шинэ захиалга үүсгэх
                                    </button>
                                </motion.div>
                            ) : (
                                <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                                    {/* Left Column: Selected iPods + Music Service + Details */}
                                    <div className="lg:col-span-7 space-y-8">
                                        {/* 1. Selected iPods */}
                                        <div className="space-y-3">
                                            <h3 className="text-sm font-bold text-[#1d1d1f] flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-[#1d1d1f] text-white text-[11px] font-mono inline-flex items-center justify-center">
                                                    1
                                                </span>
                                                Сонгосон iPod
                                            </h3>

                                            {selectedProducts.length === 0 ? (
                                                <div className="p-6 rounded-2xl bg-[#f5f5f7] border border-dashed border-[#c7c7cc] text-center space-y-3.5">
                                                    <p className="text-xs text-[#6e6e73] max-w-sm mx-auto leading-relaxed">
                                                        Одоогоор iPod сонгогдоогүй байна. Дээрх каталогоос хүссэн загвараа сонгоод захиалгаа үргэлжлүүлээрэй.
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const el = document.getElementById('catalog-section');
                                                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                                                        }}
                                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1d1d1f] hover:bg-neutral-800 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
                                                    >
                                                        <span>Каталогоос iPod сонгох</span>
                                                        <span aria-hidden="true">↑</span>
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="space-y-2.5">
                                                    {selectedProducts.map((p) => (
                                                        <div
                                                            key={p.id}
                                                            className="p-3.5 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-between gap-4"
                                                        >
                                                            <div className="flex items-center gap-3.5 min-w-0">
                                                                <img
                                                                    src={p.frontImg}
                                                                    alt={p.name}
                                                                    className="w-12 h-14 object-cover rounded-xl border border-[#d2d2d7] shrink-0"
                                                                />
                                                                <div className="min-w-0">
                                                                    <div className="text-sm font-bold text-[#1d1d1f] truncate">
                                                                        {p.name} ({p.capacity})
                                                                    </div>
                                                                    <div className="text-xs text-[#6e6e73]">
                                                                        {p.color} · {getCableLabel(p.includesCable, true)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-3 shrink-0">
                                                                <span className="text-sm font-bold font-mono text-[#1d1d1f]">
                                                                    {p.price.toLocaleString()} ₮
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleSelectProduct(p.id)}
                                                                    className="w-7 h-7 rounded-full bg-white hover:bg-rose-50 border border-[#d2d2d7] hover:border-rose-300 text-[#6e6e73] hover:text-rose-600 flex items-center justify-center text-xs transition-colors cursor-pointer"
                                                                    title="Хасах"
                                                                >
                                                                    ✕
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}

                                                    {hasThirdGenSelected && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setAddFirewire((prev) => !prev)}
                                                            className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                                                                addFirewire
                                                                    ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400/20'
                                                                    : 'bg-amber-50/50 hover:bg-amber-50 border-amber-200'
                                                            }`}
                                                        >
                                                            <div className="flex items-start gap-3">
                                                                <span
                                                                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-bold transition-colors ${
                                                                        addFirewire
                                                                            ? 'bg-amber-600 border-amber-600 text-white'
                                                                            : 'bg-white border-amber-400 text-transparent'
                                                                    }`}
                                                                >
                                                                    ✓
                                                                </span>
                                                                <div>
                                                                    <div className="text-xs font-bold text-[#1d1d1f]">
                                                                        ⚡ 12V FireWire цэнэглэгч нэмэх (3rd Gen)
                                                                    </div>
                                                                    <div className="text-[11px] text-[#6e6e73] mt-0.5 leading-snug">
                                                                        iPod 3rd Gen нь энгийн USB-ээр цэнэг авдаггүй тул 12V FireWire тусдаа авч болно.
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <span className="text-xs sm:text-sm font-extrabold font-mono text-amber-800 whitespace-nowrap shrink-0">
                                                                +{FIREWIRE_PRICE.toLocaleString()} ₮
                                                            </span>
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* 2. Music Preloading Service */}
                                        <div className="space-y-3 pt-4 border-t border-[#e5e5ea]">
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="text-sm font-bold text-[#1d1d1f] flex items-center gap-2">
                                                    <span className="w-5 h-5 rounded-full bg-[#1d1d1f] text-white text-[11px] font-mono inline-flex items-center justify-center">
                                                        2
                                                    </span>
                                                    Дуу хөгжим суулгуулах (Сонголтоор)
                                                </h3>
                                                <span className="text-[11px] font-mono font-semibold text-[#0071e3]">
                                                    100 – 200 ₮ / дуу
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                                {MUSIC_TIERS.map((tier) => {
                                                    const active = musicTier === tier.id;
                                                    return (
                                                        <button
                                                            key={tier.id}
                                                            type="button"
                                                            onClick={() => setMusicTier(tier.id)}
                                                            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                                                active
                                                                    ? 'bg-[#0071e3]/[0.06] border-[#0071e3] ring-1 ring-[#0071e3]/20'
                                                                    : 'bg-[#f5f5f7] border-[#e5e5ea] hover:border-[#c7c7cc]'
                                                            }`}
                                                        >
                                                            <div>
                                                                <div className="text-xs font-bold text-[#1d1d1f]">
                                                                    {tier.title}
                                                                </div>
                                                                <div className="text-[11px] text-[#6e6e73] mt-1 leading-snug">
                                                                    {tier.subtitle}
                                                                </div>
                                                            </div>
                                                            <div className="mt-2.5 text-xs font-mono font-bold text-[#0066cc]">
                                                                {tier.pricePerSong > 0
                                                                    ? `${tier.pricePerSong} ₮ / дуу`
                                                                    : 'Үнэгүй (0 ₮)'}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {musicTier !== 'none' && (
                                                <div className="p-4 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] space-y-3">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                        <div>
                                                            <label
                                                                htmlFor="song-count-input"
                                                                className="text-xs font-bold text-[#1d1d1f] block"
                                                            >
                                                                Суулгах дууны багцаа тоо:
                                                            </label>
                                                            <span className="text-[11px] text-[#6e6e73]">
                                                                Хүссэн дуу, хамтлаг, цомгийн нэрсээ доорх тайлбар хэсэгт
                                                                бичээрэй.
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <input
                                                                id="song-count-input"
                                                                type="number"
                                                                min="1"
                                                                max="20000"
                                                                value={songCount}
                                                                onChange={(e) => setSongCount(e.target.value)}
                                                                className="w-24 px-3 py-1.5 rounded-xl bg-white border border-[#c7c7cc] text-sm font-mono font-bold text-center focus:outline-none focus:border-[#0071e3]"
                                                            />
                                                            <span className="text-xs text-[#6e6e73]">дуу</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e5e5ea]">
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {SONG_PRESETS.map((preset) => (
                                                                <button
                                                                    key={preset}
                                                                    type="button"
                                                                    onClick={() => setSongCount(preset)}
                                                                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                                                                        Number(songCount) === preset
                                                                            ? 'bg-[#1d1d1f] text-white'
                                                                            : 'bg-white border border-[#d2d2d7] text-[#424245] hover:border-[#86868b]'
                                                                    }`}
                                                                >
                                                                    {preset} дуу
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <div className="text-right space-y-1">
                                                            <div className="text-xs font-mono font-bold text-[#1d1d1f]">
                                                                Тооцоолсон: +{musicSubtotal.toLocaleString()} ₮
                                                            </div>
                                                            <Link
                                                                to="/demo"
                                                                className="inline-block text-[11px] font-semibold text-[#0066cc] hover:underline"
                                                            >
                                                                Жишээ тоглуулагч дээр дуу харах →
                                                            </Link>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* 3. Customer Info */}
                                        <div className="space-y-4 pt-4 border-t border-[#e5e5ea]">
                                            <h3 className="text-sm font-bold text-[#1d1d1f] flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-[#1d1d1f] text-white text-[11px] font-mono inline-flex items-center justify-center">
                                                    3
                                                </span>
                                                Худалдан авагчийн мэдээлэл
                                            </h3>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="text-xs font-semibold text-[#424245] block mb-1.5">
                                                        Нэр *
                                                    </label>
                                                    <input
                                                        type="text"
                                                        required
                                                        placeholder="Таны нэр"
                                                        value={name}
                                                        onChange={(e) => setName(e.target.value)}
                                                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f5f5f7] border border-[#d2d2d7] focus:bg-white focus:border-[#0071e3] focus:outline-none text-sm transition-colors"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-xs font-semibold text-[#424245] block mb-1.5">
                                                        Утасны дугаар *
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        required
                                                        placeholder="9900xxxx"
                                                        value={phone}
                                                        onChange={(e) => setPhone(e.target.value)}
                                                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f5f5f7] border border-[#d2d2d7] focus:bg-white focus:border-[#0071e3] focus:outline-none text-sm transition-colors"
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setDeliveryType('pickup')}
                                                    className={`p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                                        deliveryType === 'pickup'
                                                            ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
                                                            : 'bg-[#f5f5f7] text-[#424245] border-[#d2d2d7]'
                                                    }`}
                                                >
                                                    Өөрөө ирж шалгаад авна (0 ₮)
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeliveryType('delivery')}
                                                    className={`p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                                        deliveryType === 'delivery'
                                                            ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
                                                            : 'bg-[#f5f5f7] text-[#424245] border-[#d2d2d7]'
                                                    }`}
                                                >
                                                    Хүргэлтээр авах (+10,000 ₮)
                                                </button>
                                            </div>

                                            <div>
                                                <label className="text-xs font-semibold text-[#424245] block mb-1.5">
                                                    Тэмдэглэл / Суулгуулах дууны хүсэлт / Хаяг
                                                </label>
                                                <textarea
                                                    rows="3"
                                                    placeholder="Жишээ: Linkin Park, Nujabes, Монгол 90-ээд оны дуунууд суулгуулъя / Хүргэлтийн хаяг..."
                                                    value={notes}
                                                    onChange={(e) => setNotes(e.target.value)}
                                                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f5f5f7] border border-[#d2d2d7] focus:bg-white focus:border-[#0071e3] focus:outline-none text-sm resize-none transition-colors"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column: Summary & Payment Details */}
                                    <div className="lg:col-span-5 space-y-5">
                                        {/* Summary Box */}
                                        <div className="p-6 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] space-y-4">
                                            <h3 className="text-sm font-bold text-[#1d1d1f]">Төлбөрийн тооцоо</h3>

                                            <div className="space-y-2 text-xs text-[#424245]">
                                                <div className="flex justify-between">
                                                    <span>Сонгосон iPod ({selectedProducts.length} ш):</span>
                                                    <span className="font-mono font-semibold text-[#1d1d1f]">
                                                        {ipodsSubtotal.toLocaleString()} ₮
                                                    </span>
                                                </div>
                                                <div className="flex justify-between gap-2">
                                                    <span>Цэнэглэгч кабель:</span>
                                                    {selectedProducts.length === 0 ? (
                                                        <span className="font-medium text-[#6e6e73] text-right">
                                                            3rd Gen-ээс бусад iPod-д дагалдана
                                                        </span>
                                                    ) : selectedProducts.every((p) => !p.includesCable) ? (
                                                        <span className="font-semibold text-amber-700 text-right">
                                                            Дагалдахгүй (12V FireWire)
                                                        </span>
                                                    ) : selectedProducts.some((p) => !p.includesCable) ? (
                                                        <span className="font-semibold text-emerald-700 text-right">
                                                            3rd Gen-ээс бусдад дагалдана (0 ₮)
                                                        </span>
                                                    ) : (
                                                        <span className="font-semibold text-emerald-700 text-right">
                                                            Дагалдана (0 ₮)
                                                        </span>
                                                    )}
                                                </div>
                                                {firewireFee > 0 && (
                                                    <div className="flex justify-between">
                                                        <span>12V FireWire (3rd Gen):</span>
                                                        <span className="font-mono font-semibold text-amber-800">
                                                            +{firewireFee.toLocaleString()} ₮
                                                        </span>
                                                    </div>
                                                )}
                                                {musicTier !== 'none' && (
                                                    <div className="flex justify-between">
                                                        <span>
                                                            Дуу хуулах ({normalizedSongs} × {activeMusicTier.pricePerSong} ₮):
                                                        </span>
                                                        <span className="font-mono font-semibold text-[#1d1d1f]">
                                                            +{musicSubtotal.toLocaleString()} ₮
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between">
                                                    <span>Хүргэлт:</span>
                                                    {deliveryType === 'delivery' ? (
                                                        <span className="font-mono font-semibold text-[#1d1d1f]">
                                                            +{DELIVERY_FEE.toLocaleString()} ₮
                                                        </span>
                                                    ) : (
                                                        <span className="font-medium text-[#6e6e73]">
                                                            0 ₮ (Өөрөө авна)
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="pt-4 border-t border-[#d2d2d7] flex items-baseline justify-between">
                                                <span className="text-xs font-bold uppercase tracking-wide text-[#6e6e73]">
                                                    Нийт төлөх дүн
                                                </span>
                                                <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[#1d1d1f] tracking-tight">
                                                    {grandTotal.toLocaleString()} ₮
                                                </span>
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={status === 'loading'}
                                                className="w-full py-3.5 px-6 rounded-2xl text-sm font-bold text-white bg-gradient-to-b from-[#2c8ff8] to-[#0071e3] hover:from-[#3698ff] hover:to-[#0066cc] disabled:opacity-60 border border-[#0062c4] shadow-[0_4px_12px_rgba(0,113,227,0.3),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all cursor-pointer flex items-center justify-center gap-2"
                                            >
                                                {status === 'loading' ? 'Илгээж байна...' : 'Захиалга илгээх →'}
                                            </button>

                                            {status === 'error' && (
                                                <p className="text-xs text-rose-600 font-medium text-center">
                                                    {errorMessage || 'Алдаа гарлаа. Та утас (60421111), info@ipodmongolia.store эсвэл Facebook хуудсаар шууд холбогдоно уу.'}
                                                </p>
                                            )}
                                        </div>

                                        {/* Payment Note & Contact Box */}
                                        <div className="p-5 rounded-2xl bg-white border border-[#e5e5ea] space-y-4">
                                            <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80">
                                                <h4 className="text-xs font-bold text-[#1d1d1f]">
                                                    Төлбөр ба Баталгаажуулалт
                                                </h4>
                                                <p className="text-[11px] text-[#424245] mt-1 leading-relaxed">
                                                    Захиалга илгээсний дараа шилжүүлэг хийх дансны мэдээлэл харагдана.
                                                    Данс руу гүйлгээ хийж байж таны захиалга баталгаажна.
                                                </p>
                                            </div>

                                            <div className="pt-3 border-t border-[#e5e5ea] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                                <a
                                                    href="tel:60421111"
                                                    className="p-3 rounded-xl bg-[#f5f5f7] hover:bg-[#ececf0] border border-[#e5e5ea] transition-colors"
                                                >
                                                    <div className="text-[10px] text-[#6e6e73]">Утас</div>
                                                    <div className="font-bold font-mono text-[#1d1d1f] mt-0.5">
                                                        60421111
                                                    </div>
                                                </a>
                                                <a
                                                    href="https://facebook.com/iPodMongolia"
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-3 rounded-xl bg-[#f5f5f7] hover:bg-[#ececf0] border border-[#e5e5ea] transition-colors"
                                                >
                                                    <div className="text-[10px] text-[#6e6e73]">Facebook</div>
                                                    <div className="font-bold text-[#0066cc] mt-0.5 truncate">
                                                        /iPodMongolia ↗
                                                    </div>
                                                </a>
                                                <a
                                                    href="mailto:info@ipodmongolia.store"
                                                    className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#f5f5f7] hover:bg-[#ececf0] border border-[#e5e5ea] transition-colors flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5"
                                                >
                                                    <span className="text-[10px] text-[#6e6e73]">Имэйл</span>
                                                    <span className="font-semibold text-[#1d1d1f] break-all">
                                                        info@ipodmongolia.store
                                                    </span>
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                        </motion.section>
                    )}
                </AnimatePresence>

                {/* Cross-Link Promo Card to Custom Workshop & Interactive Simulator */}
                <section className="rounded-3xl bg-gradient-to-br from-[#1d1d1f] via-[#2b2b30] to-[#121215] text-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 shadow-xl">
                    <div className="lg:col-span-7 space-y-4">
                        <div className="space-y-2 max-w-xl">
                            <span className="text-[11px] font-mono uppercase tracking-widest text-indigo-300">
                                iPod Mongolia Custom Workshop
                            </span>
                            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                                Танд хуучин эсвэл батарей муудсан iPod Classic байгаа юу?
                            </h3>
                            <p className="text-sm text-neutral-300 leading-relaxed">
                                Өөрийн iPod-д 128GB–512GB SD карт, 2000mAh батарей, өнгө өнгийн металл урд болон U2 арын гэр,
                                дэлгэц захиалан суулгуулаарай. Хажуу талын загваруудаас сонгоод шууд дарж туршиж үзэх боломжтой:
                            </p>
                        </div>

                        {/* Interactive Model Switcher */}
                        <div className="space-y-2.5 pt-1">
                            <div className="flex flex-wrap gap-1.5">
                                {IPOD_MODELS.map((m) => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setWorkshopSimModel(m.id)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-mono border transition-all cursor-pointer ${
                                            workshopSimModel === m.id
                                                ? 'bg-indigo-500/25 border-indigo-400 text-white font-bold'
                                                : 'bg-white/5 border-white/15 text-neutral-300 hover:bg-white/10 hover:text-white'
                                        }`}
                                    >
                                        {m.shortName}
                                    </button>
                                ))}
                            </div>

                            {workshopSimModel === 'mini' && (
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-mono text-neutral-400">Mini өнгө:</span>
                                    {MINI_COLORS.map((c) => (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => setWorkshopMiniColor(c.id)}
                                            aria-label={`Mini ${c.label}`}
                                            className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                                                workshopMiniColor === c.id
                                                    ? 'ring-2 ring-white scale-110 border-transparent'
                                                    : 'border-white/30'
                                            }`}
                                            style={{ backgroundColor: c.hex }}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Link
                                to="/ipod"
                                className="px-6 py-3.5 rounded-full bg-white hover:bg-neutral-100 text-[#1d1d1f] font-bold text-sm transition-all shrink-0 shadow-lg"
                            >
                                Custom Modding хийлгэх →
                            </Link>
                            <Link
                                to="/demo"
                                className="px-5 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-all shrink-0"
                            >
                                Бүтэн симулятор (/demo)
                            </Link>
                        </div>
                    </div>

                    <div className="lg:col-span-5 flex flex-col items-center">
                        <InteractiveIpodDevice
                            model={workshopSimModel}
                            miniColor={workshopMiniColor}
                            size="compact"
                            flat
                            initialScreen="menu"
                            onChassisClick={() => {
                                const order = IPOD_MODELS.map((m) => m.id);
                                setWorkshopSimModel((curr) => order[(order.indexOf(curr) + 1) % order.length]);
                            }}
                        />
                        <span className="mt-2.5 text-[10px] font-mono text-neutral-400 text-center">
                            Их бие дээр дарж загвар солих · MENU / Select эсвэл цагиргийг гүйлгэж туршина уу
                        </span>
                    </div>
                </section>

                {/* Collapsible Care Guide & FAQ Section */}
                <section id="care-guide-section" className="pt-4 scroll-mt-20">
                    <div className="bg-white rounded-3xl border border-[#e5e5ea] shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
                        <div className="px-6 sm:px-8 py-5 border-b border-[#e5e5ea] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6e73] block">
                                    Care Guide &amp; FAQ
                                </span>
                                <h2 className="text-lg sm:text-xl font-bold text-[#1d1d1f] tracking-tight mt-0.5">
                                    iPod хэрэглэгчийн санамж ба түгээмэл асуулт
                                </h2>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const allOpen = ['01', '02', '03', '04', '05', '06'].every((id) => openCareItems[id]);
                                        setOpenCareItems(
                                            allOpen
                                                ? {}
                                                : { '01': true, '02': true, '03': true, '04': true, '05': true, '06': true }
                                        );
                                    }}
                                    className="px-3.5 py-2 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] border border-[#d2d2d7] text-[#1d1d1f] text-xs font-semibold transition-colors cursor-pointer"
                                >
                                    {['01', '02', '03', '04', '05', '06'].every((id) => openCareItems[id])
                                        ? 'Бүгдийг хураах'
                                        : 'Бүгдийг нээх'}
                                </button>
                                <a
                                    href="/ipods/ipod-mongolia-care-guide.pdf"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#1d1d1f] hover:bg-neutral-800 text-white text-xs font-semibold transition-colors"
                                >
                                    <span>PDF (A5)</span>
                                    <span aria-hidden="true">↗</span>
                                </a>
                            </div>
                        </div>

                        <div className="divide-y divide-[#ececf0] text-xs text-[#3a3a3c]">
                            {[
                                {
                                    id: '01',
                                    title: 'Хатуу диск (HDD) ба соронзноос хамгаалах',
                                    content: (
                                        <ul className="space-y-1.5 pl-5 list-disc marker:text-[#1d1d1f] leading-relaxed">
                                            <li>
                                                <strong className="text-[#1d1d1f]">Classic, 3rd/4th Gen, Photo, Mini</strong> нь механик хатуу дисктэй (<strong className="text-[#1d1d1f]">HDD</strong>) тул унагаах, доргиохоос зайлсхийнэ.
                                            </li>
                                            <li>
                                                <strong className="text-[#1d1d1f]">MagSafe цэнэглэгч</strong>, хүчтэй соронзтой цүнх/түрийвч, <strong className="text-[#1d1d1f]">том спикерийн соронз</strong> дээр удаан тавьж болохгүй.
                                            </li>
                                        </ul>
                                    ),
                                },
                                {
                                    id: '02',
                                    title: 'Батарей цэнэглэлт ба хадгалалт',
                                    content: (
                                        <ul className="space-y-1.5 pl-5 list-disc marker:text-[#1d1d1f] leading-relaxed">
                                            <li>
                                                <strong className="text-[#1d1d1f]">0% болгоод удааж болохгүй.</strong> Удаан цэнэггүй хэвтвэл батарей нурж, дахин цэнэг авахаа болих эрсдэлтэй.
                                            </li>
                                            <li>
                                                Удаан хэрэглэхгүй бол <strong className="text-[#1d1d1f]">50–70% цэнэгтэй</strong> хадгалж, сард 1 удаа шалгана уу. Хүйтэн, халуун, ус чийгээс хол байлгана.
                                            </li>
                                        </ul>
                                    ),
                                },
                                {
                                    id: '03',
                                    title: 'Цэнэглэгчийн анхааруулга (12V FireWire ба 5V USB)',
                                    content: (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="p-3.5 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-start gap-3">
                                                <span className="px-2 py-1 rounded-md border border-[#1d1d1f] bg-white font-mono text-[11px] font-bold text-[#1d1d1f] shrink-0 text-center leading-tight">
                                                    12V<span className="block text-[8px] font-semibold text-[#6e6e73]">FW</span>
                                                </span>
                                                <div>
                                                    <div className="font-semibold text-[#1d1d1f]">iPod 3rd Gen (Touch Buttons)</div>
                                                    <p className="text-[11px] text-[#424245] mt-0.5 leading-snug">
                                                        Зөвхөн 12V FireWire адаптераар цэнэглэгдэнэ. <strong className="text-[#1d1d1f]">USB-ээр цэнэг авахгүй.</strong>
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="p-3.5 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-start gap-3">
                                                <span className="px-2 py-1 rounded-md border border-[#1d1d1f] bg-white font-mono text-[11px] font-bold text-[#1d1d1f] shrink-0 text-center leading-tight">
                                                    5V<span className="block text-[8px] font-semibold text-[#6e6e73]">USB</span>
                                                </span>
                                                <div>
                                                    <div className="font-semibold text-[#1d1d1f]">Nano 4th Gen г.м шинэ загвар</div>
                                                    <p className="text-[11px] text-[#424245] mt-0.5 leading-snug">
                                                        Зөвхөн 5V (1A–2A) USB адаптер / компьютер. <strong className="text-[#1d1d1f]">FireWire-ээр цэнэг авахгүй.</strong>
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ),
                                },
                                {
                                    id: '04',
                                    title: 'Компьютерт холбох, Sync & Restore анхаарах зүйлс',
                                    content: (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                            <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                                <div className="font-semibold text-[#1d1d1f]">Sync / Erase and Sync</div>
                                                <p className="text-[11px] text-[#424245] mt-1 leading-relaxed">
                                                    Хоосон эсвэл өөр хүний iTunes / Finder дээр «Sync» / «Erase and Sync» дарвал бүх дуу нэг дор устдаг.
                                                </p>
                                            </div>
                                            <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                                <div className="font-semibold text-[#1d1d1f]">Restore iPod</div>
                                                <p className="text-[11px] text-[#424245] mt-1 leading-relaxed">
                                                    «Restore iPod» дарвал төхөөрөмж дээрх бүх мэдээлэл, дуу хөгжим бүрмөсөн устна.
                                                </p>
                                            </div>
                                            <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                                <div className="font-semibold text-[#1d1d1f]">Windows (FAT32) · Mac (HFS+)</div>
                                                <p className="text-[11px] text-[#424245] mt-1 leading-relaxed">
                                                    Өөр системтэй компьютерт (ялангуяа Mac форматтайг Windows дээр) залгахад «Needs to be restored» гардаг тул яаран Restore бүү дар.
                                                </p>
                                            </div>
                                            <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                                <div className="font-semibold text-[#1d1d1f]">Eject хийж салгах</div>
                                                <p className="text-[11px] text-[#424245] mt-1 leading-relaxed">
                                                    <em>«Do not disconnect»</em> арилтал хүлээж, Finder / iTunes дээрээс заавал Eject дарж салгана уу.
                                                </p>
                                            </div>
                                        </div>
                                    ),
                                },
                                {
                                    id: '05',
                                    title: 'Хуучин төхөөрөмжийн нөхцөл ба дагалдах зүйлс',
                                    content: (
                                        <p className="text-[#424245] leading-relaxed">
                                            <strong className="text-[#1d1d1f]">15–20 жилийн настай хуучин төхөөрөмж</strong> тул шинэ утас шиг олон хоног 100% алдаагүй ажиллах баталгаа байхгүй. Худалдан авахдаа дэлгэц, товчлуур, 3.5mm оролт болон цэнэглэлтээ сайтар шалгаад авна уу. <strong className="text-[#1d1d1f]">Чихэвч дагалдахгүй.</strong>
                                        </p>
                                    ),
                                },
                                {
                                    id: '06',
                                    title: 'Загвар бүрийн удирдлагын ялгаа (Classic, 4G, 3G, Mini)',
                                    content: (
                                        <div className="space-y-3 text-[#424245] leading-relaxed">
                                            <p>
                                                <strong className="text-[#1d1d1f]">MENU</strong> дарж буцах, голын товчоор сонгох, <strong className="text-[#1d1d1f]">Hold</strong> унтраалгаар халаасанд санамсаргүй дарагдахаас түгжинэ. Харин <strong className="text-[#1d1d1f]">iPod 3rd Gen (2003)</strong> нь дэлгэцийн доор улбар шар гэрэлтдэг 4 мэдрэгч товчлууртай байдгаараа онцлог.
                                            </p>
                                            <Link
                                                to="/demo"
                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1d1d1f] hover:bg-neutral-800 text-white text-xs font-semibold transition-colors"
                                            >
                                                <span>Interactive Симулятор дээр туршиж үзэх</span>
                                                <span aria-hidden="true">→</span>
                                            </Link>
                                        </div>
                                    ),
                                },
                            ].map((item) => {
                                const isOpen = Boolean(openCareItems[item.id]);
                                return (
                                    <div key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => toggleCareItem(item.id)}
                                            aria-expanded={isOpen}
                                            className="w-full px-6 sm:px-8 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#fafafa] transition-colors cursor-pointer"
                                        >
                                            <span className="flex items-baseline gap-3">
                                                <span className="text-[11px] font-mono font-semibold text-[#86868b]">
                                                    {item.id}
                                                </span>
                                                <span className="text-sm font-semibold text-[#1d1d1f]">
                                                    {item.title}
                                                </span>
                                            </span>
                                            <svg
                                                width="16"
                                                height="16"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className={`text-[#6e6e73] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                                            >
                                                <polyline points="6 9 12 15 18 9" />
                                            </svg>
                                        </button>
                                        {isOpen && (
                                            <div className="px-6 sm:px-8 pb-5 pl-12 sm:pl-14">
                                                {item.content}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
                {/* Bottom Family Showcase (moved from Hero) */}
                <section className="pt-4">
                    <div className="bg-white rounded-3xl border border-[#e5e5ea] shadow-[0_2px_12px_rgba(0,0,0,0.03)] px-4 sm:px-8 pt-6 pb-5 text-center overflow-hidden">
                        <div className="max-w-[790px] mx-auto">
                            <img
                                src="/ipods/ipod-mongolia-hero.webp"
                                alt="iPod Mongolia — Classic, Video, Nano болон Mini цуглуулга"
                                loading="lazy"
                                className="w-full aspect-[19/9] sm:aspect-[21/9] object-cover object-[50%_55%] block select-none mix-blend-multiply"
                            />
                        </div>
                        <p className="mt-2 text-xs text-[#6e6e73]">
                            iPod Classic · Video · Nano · Mini — бүх үеийн цуглуулга
                        </p>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 text-center text-xs text-[#6e6e73] space-y-2">
                <p className="font-medium text-[#424245]">iPod Mongolia · Улаанбаатар</p>
                <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                    <span>Оригинал Apple iPod</span>
                    <span>·</span>
                    <span>
                        Утас:{' '}
                        <a href="tel:60421111" className="font-mono font-semibold text-[#1d1d1f] hover:underline">
                            60421111
                        </a>
                    </span>
                    <span>·</span>
                    <a href="mailto:info@ipodmongolia.store" className="font-medium text-[#1d1d1f] hover:underline">
                        info@ipodmongolia.store
                    </a>
                    <span>·</span>
                    <a
                        href="https://facebook.com/iPodMongolia"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0066cc] hover:underline"
                    >
                        Facebook
                    </a>
                    <span>·</span>
                    <a
                        href="/ipods/ipod-mongolia-care-guide.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#1d1d1f] hover:underline"
                    >
                        Санамж PDF
                    </a>
                </p>
            </footer>

            {/* Floating Quick Bar when items are selected */}
            <AnimatePresence>
                {selectedProducts.length > 0 && status !== 'success' && (
                    <motion.div
                        initial={{ y: 80, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 80, opacity: 0 }}
                        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl bg-white/95 backdrop-blur-xl border border-[#c7c7cc] shadow-[0_10px_30px_rgba(0,0,0,0.14)] rounded-full px-4 py-2.5 flex items-center justify-between gap-4"
                    >
                        <div className="min-w-0 pl-2">
                            <div className="text-xs font-bold text-[#1d1d1f] truncate">
                                Сонгосон: {selectedProducts.length} iPod
                            </div>
                            <div className="text-[11px] font-mono text-[#0066cc] font-semibold">
                                Нийт: {grandTotal.toLocaleString()} ₮
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                const targetId =
                                    selectedProducts.length > 0 || status === 'success'
                                        ? 'checkout-section'
                                        : 'catalog-section';
                                const el = document.getElementById(targetId);
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="px-5 py-2 rounded-full text-xs font-bold text-white bg-gradient-to-b from-[#2c8ff8] to-[#0071e3] hover:from-[#3698ff] hover:to-[#0066cc] border border-[#0062c4] shrink-0 cursor-pointer"
                        >
                            Захиалга өгөх ↓
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Product Detail & Gallery Modal */}
            <AnimatePresence>
                {activeProduct && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setActiveProduct(null)}
                        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.96, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.96, opacity: 0 }}
                            transition={{ type: 'spring', duration: 0.35 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-3xl border border-[#d2d2d7] max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl grid grid-cols-1 md:grid-cols-12 relative"
                        >
                            <button
                                type="button"
                                onClick={() => setActiveProduct(null)}
                                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] border border-[#d2d2d7] flex items-center justify-center text-[#1d1d1f] cursor-pointer"
                                title="Хаах"
                            >
                                ✕
                            </button>

                            {/* Gallery Side */}
                            <div className="md:col-span-6 bg-[#f5f5f7] p-4 sm:p-6 flex flex-col items-center justify-center gap-4">
                                <div
                                    className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden bg-white border border-[#e5e5ea] touch-pan-y select-none"
                                    onTouchStart={(e) => {
                                        const touch = e.touches[0];
                                        if (touch) {
                                            modalTouchRef.current = { x: touch.clientX, y: touch.clientY };
                                        }
                                    }}
                                    onTouchEnd={(e) => {
                                        const touch = e.changedTouches[0];
                                        if (!touch) return;
                                        const dx = touch.clientX - modalTouchRef.current.x;
                                        const dy = touch.clientY - modalTouchRef.current.y;
                                        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                                            stepModalSide(dx < 0 ? 1 : -1);
                                        }
                                    }}
                                >
                                    <img
                                        src={
                                            modalSide === 'extra' && activeProduct.extraImg
                                                ? activeProduct.extraImg
                                                : modalSide === 'back' && activeProduct.backImg
                                                    ? activeProduct.backImg
                                                    : activeProduct.frontImg
                                        }
                                        alt={activeProduct.name}
                                        draggable={false}
                                        className={`w-full h-full object-cover ${
                                            activeProduct.soldOut ? 'grayscale-[25%] opacity-90' : ''
                                        }`}
                                    />
                                    {activeProduct.backImg && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => stepModalSide(-1)}
                                                aria-label="Өмнөх зураг"
                                                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#d2d2d7] text-[#1d1d1f] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                                            >
                                                ‹
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => stepModalSide(1)}
                                                aria-label="Дараагийн зураг"
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#d2d2d7] text-[#1d1d1f] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                                            >
                                                ›
                                            </button>
                                        </>
                                    )}
                                </div>
                                {activeProduct.backImg && (
                                    <div
                                        className={`grid gap-2.5 w-full max-w-sm ${
                                            activeProduct.extraImg ? 'grid-cols-3' : 'grid-cols-2'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setModalSide('front')}
                                            className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                                modalSide === 'front'
                                                    ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
                                                    : 'bg-white text-[#424245] border-[#d2d2d7]'
                                            }`}
                                        >
                                            {activeProduct.frontLabel || 'Урд тал'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setModalSide('back')}
                                            className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                                modalSide === 'back'
                                                    ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
                                                    : 'bg-white text-[#424245] border-[#d2d2d7]'
                                            }`}
                                        >
                                            {activeProduct.backLabel || 'Ар тал'}
                                        </button>
                                        {activeProduct.extraImg && (
                                            <button
                                                type="button"
                                                onClick={() => setModalSide('extra')}
                                                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                                    modalSide === 'extra'
                                                        ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
                                                        : 'bg-white text-[#424245] border-[#d2d2d7]'
                                                }`}
                                            >
                                                {activeProduct.extraLabel || 'Нэмэлт'}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Details Side */}
                            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <span
                                            className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold border ${getBadgeClasses(
                                                activeProduct.badgeTone
                                            )}`}
                                        >
                                            {activeProduct.tag}
                                        </span>
                                        <h3 className="text-2xl font-extrabold text-[#1d1d1f] mt-2">
                                            {activeProduct.name}
                                        </h3>
                                        <p className="text-sm font-medium text-[#6e6e73]">
                                            {activeProduct.subtitle}
                                        </p>
                                    </div>

                                    <p className="text-sm text-[#424245] leading-relaxed">
                                        {activeProduct.description}
                                    </p>

                                    <div className="rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] divide-y divide-[#e5e5ea] text-xs">
                                        <div className="px-4 py-2.5 flex justify-between">
                                            <span className="text-[#6e6e73]">Багтаамж</span>
                                            <span className="font-mono font-semibold text-[#1d1d1f]">
                                                {activeProduct.capacity}
                                            </span>
                                        </div>
                                        <div className="px-4 py-2.5 flex justify-between">
                                            <span className="text-[#6e6e73]">Он</span>
                                            <span className="font-mono font-semibold text-[#1d1d1f]">
                                                {activeProduct.year}
                                            </span>
                                        </div>
                                        <div className="px-4 py-2.5 flex justify-between">
                                            <span className="text-[#6e6e73]">Аудио DAC</span>
                                            <span className="font-mono font-semibold text-[#1d1d1f]">
                                                {activeProduct.dac}
                                            </span>
                                        </div>
                                        <div className="px-4 py-2.5 flex justify-between gap-4">
                                            <span className="text-[#6e6e73] shrink-0">Байдал</span>
                                            <span className="font-medium text-right text-[#1d1d1f]">
                                                {activeProduct.condition}
                                            </span>
                                        </div>
                                        {!activeProduct.soldOut && (
                                            <div className="px-4 py-2.5 flex justify-between gap-4">
                                                <span className="text-[#6e6e73] shrink-0">Цэнэглэгч</span>
                                                <span
                                                    className={`font-semibold text-right ${
                                                        activeProduct.includesCable ? 'text-emerald-700' : 'text-amber-700'
                                                    }`}
                                                >
                                                    {getCableLabel(activeProduct.includesCable)}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-[#e5e5ea] space-y-3">
                                    {activeProduct.soldOut || activeProduct.reserved ? (
                                        <>
                                            <div className="flex items-baseline justify-between">
                                                <span className="text-xs font-medium text-[#6e6e73]">Төлөв</span>
                                                <span
                                                    className={`px-3 py-1 rounded-full text-white text-sm font-extrabold font-mono uppercase tracking-wide ${
                                                        activeProduct.soldOut ? 'bg-red-600' : 'bg-amber-500'
                                                    }`}
                                                >
                                                    {activeProduct.soldOut ? 'Зарагдсан (Sold Out)' : 'Захиалгатай (Reserved)'}
                                                </span>
                                            </div>
                                            <Link
                                                to="/ipod"
                                                onClick={() => setActiveProduct(null)}
                                                className="w-full py-3.5 px-6 rounded-2xl text-sm font-bold text-[#1d1d1f] bg-gradient-to-b from-white to-[#ececf0] hover:to-[#e0e0e6] border border-[#c7c7cc] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all flex items-center justify-center"
                                            >
                                                Ижил загвар захиалах / Custom Workshop →
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <div className="flex items-baseline justify-between">
                                                <span className="text-xs font-medium text-[#6e6e73]">Бэлэн үнэ</span>
                                                <span className="text-2xl font-extrabold font-mono text-[#1d1d1f]">
                                                    {activeProduct.price.toLocaleString()} ₮
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => selectAndScrollToCheckout(activeProduct.id)}
                                                className="w-full py-3.5 px-6 rounded-2xl text-sm font-bold text-white bg-gradient-to-b from-[#2c8ff8] to-[#0071e3] hover:from-[#3698ff] hover:to-[#0066cc] border border-[#0062c4] shadow-[0_4px_12px_rgba(0,113,227,0.3),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all cursor-pointer"
                                            >
                                                Энэ iPod-г захиалах →
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
