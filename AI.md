# Авторство та використання ШІ: історія розроблення

Коротко про це сказано на [головній сторінці сайту](https://partykao.github.io/wireless-security-virtual-lab/#ai). Тут подано подробиці за п. 3.8 [Положення Львівської політехніки про використання штучного інтелекту](https://lpnu.ua/polozhennia-pro-vykorystannia-shtuchnoho-intelektu) (наказ № 493-1-10 від 03.07.2026).

## Внесок авторки
**Ольга Партика — авторка ідей та навчальних вправ.** Їй належать:
- навчальна концепція, методичні вимоги й педагогічні рішення;
- навчальна мета кожної вправи, її умови та вимоги до інтерфейсу, з яких починалася робота з інструментами ШІ;
- призначення вправ: «Явір» – для молодших курсів, зв’язок у польовому шпиталі – окрема вправа;
- зауваження, за якими вправи уточнювали.

За зміст матеріалів відповідає авторка. Оцінку ставить викладач, а не програма.

## Інструменти ШІ
У грудні 2026 – січні 2027 року під час роботи над сайтом використано інструменти генеративного ШІ Claude (Anthropic), ChatGPT і Codex (OpenAI). Вони допомагали з такими завданнями:
- програмування лабораторних, полігонів і віртуального комп’ютера;
- підготовка текстів завдань, інструкцій і пояснень;
- графіка й емблеми;
- переклад англійською;
- тестування.

## Доопрацювання й перевірка
- Вправи уточнювали за зауваженнями авторки та відгуками про роботу тренажерів.
- Автоматичні тести: `wireless/stand/test.js`, `wireless/gear/test.js`, `i18n/test.js`.
- Обома мовами перевірено запуск зміни в «Яворі», розрахунки для п’яти порогів детектора у «Смереці», підрахунок балів у «Дуб Tactical» і чотири завдання на робочому столі.

## Хід робіт
Ідея курсу виникла раніше, розроблення почалося в листопаді 2026 року. Далі – коли створювали сайт із вправами.
- **20–22 грудня 2026:** перші версії лабораторних і тренажерів ТБЗЗ.
- **22–24 грудня 2026:** інструкції до десяти робіт, віртуальний комп’ютер, зміна «Явір», практикум із приладами.
- **27 грудня 2026:** кіберполігон «Смерека», 17 модулів.
- **28–29 грудня 2026:** стенд ТБЗЗ для всіх десяти робіт.
- **1–2 січня 2027:** англійська версія, демовправа «Смереки», «Дуб Tactical», окремий сайт, нова головна сторінка, робочий стіл і переходи між полігонами.
- **Весняний семестр 2027:** апробація.

Перебіг роботи видно в [історії комітів](https://github.com/PartykaO/wireless-security-virtual-lab/commits/main).

# Authorship and use of AI: development history

A short statement is on the [home page](https://partykao.github.io/wireless-security-virtual-lab/en/#ai). This page gives the details required by clause 3.8 of the Lviv Polytechnic AI policy (Order No. 493-1-10 of 3 July 2026).

## The author’s contribution
**Olha Partyka developed the original concepts and authored the exercises.** Her contribution includes:
- the teaching concept, methodological requirements and pedagogical decisions;
- the learning goal and conditions of each exercise and the interface requirements, which were the starting point for work with AI tools;
- the purpose of the exercises: Yavir is meant for junior students, and communications at a field hospital became a separate exercise;
- the comments that guided revisions.

The author is responsible for the content. Grades are given by the teacher, not by the software.

## AI tools
The generative AI tools Claude (Anthropic), ChatGPT and Codex (OpenAI) were used while the website was being built, in December 2026 and January 2027. They helped with:
- programming the labs, the ranges and the virtual computer;
- drafting task texts, instructions and explanations;
- graphics and emblems;
- English translation;
- testing.

## Timeline
The idea came earlier. Work on the course began in November 2026, the website with the exercises was built in December 2026 and January 2027, and the course will be piloted in the spring semester of 2027.

## Revision and testing
The exercises were refined using the author’s comments and feedback from using the simulators. Automated tests cover the lab bench, the instrument trainer and the translation. Checks in both languages covered the Yavir shift, the five detector thresholds in Smereka, scoring in Dub Tactical and the four desktop tasks.
