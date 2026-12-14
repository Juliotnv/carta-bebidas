/**
 * Traducción de los PRODUCTOS: nombres, descripciones y recetas.
 *
 * En los datos todo se guarda en español (es lo que escribe el dueño y lo que lee el bar en el pedido);
 * aquí solo se traduce al mostrarlo. Un texto que no está en las tablas se enseña tal cual, en español,
 * y las marcas (Havana Club, Johnnie Walker…) no se tocan.
 *
 * Cada fila: español, inglés, francés, alemán, italiano, ruso.
 * En las descripciones, «#» es un número (se copia con el formato del idioma) y «#y» en ruso es
 * el número con «год / года / лет», así una misma fila sirve para 12, 18 o 21 años.
 */
import { localNumber } from "./format";
import type { Lang } from "./i18n";

type Row = [es: string, en: string, fr: string, de: string, it: string, ru: string];
type Other = Exclude<Lang, "es">;
const COLUMN: Record<Other, number> = { en: 1, fr: 2, de: 3, it: 4, ru: 5 };

const norm = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const NUMBER = /\d+(?:[.,]\d+)*/g;
/** La clave de una descripción: sin tildes, sin el punto final y con los números como «#». */
const descKey = (t: string) => norm(t).replace(NUMBER, "#").replace(/\.$/, "");

/* ---------- Nombres de productos e ingredientes de las recetas ---------- */

const WORDS: Row[] = [
  // Cócteles
  ["Mojito", "Mojito", "Mojito", "Mojito", "Mojito", "Мохито"],
  ["Cuba Libre", "Cuba Libre", "Cuba Libre", "Cuba Libre", "Cuba Libre", "Куба либре"],
  ["Martini Seco", "Dry Martini", "Dry Martini", "Trockener Martini", "Martini Dry", "Сухой мартини"],
  ["Dry Martini", "Dry Martini", "Dry Martini", "Dry Martini", "Martini Dry", "Сухой мартини"],
  ["Clover Club", "Clover Club", "Clover Club", "Clover Club", "Clover Club", "Клевер клаб"],
  ["Gin Tonic", "Gin & Tonic", "Gin tonic", "Gin Tonic", "Gin tonic", "Джин-тоник"],
  ["Gin con Ginger Ale", "Gin & Ginger Ale", "Gin ginger ale", "Gin mit Ginger Ale", "Gin e ginger ale", "Джин с имбирным элем"],
  ["Gin Tonic Rosado", "Pink Gin & Tonic", "Gin tonic rosé", "Pink Gin Tonic", "Gin tonic rosa", "Розовый джин-тоник"],
  ["Margarita", "Margarita", "Margarita", "Margarita", "Margarita", "Маргарита"],
  ["Daiquirí", "Daiquiri", "Daïquiri", "Daiquiri", "Daiquiri", "Дайкири"],
  ["Daiquirí de fresa", "Strawberry Daiquiri", "Daïquiri fraise", "Erdbeer-Daiquiri", "Daiquiri alla fragola", "Клубничный дайкири"],
  ["Mary Pickford", "Mary Pickford", "Mary Pickford", "Mary Pickford", "Mary Pickford", "Мэри Пикфорд"],
  ["Cubanito", "Cubanito", "Cubanito", "Cubanito", "Cubanito", "Кубанито"],
  ["Cubata", "Rum & Cola", "Rhum-cola", "Rum-Cola", "Rum e cola", "Ром с колой"],
  ["Ron Collins", "Rum Collins", "Rhum Collins", "Rum Collins", "Rum Collins", "Ром Коллинз"],
  ["Piña Colada", "Piña Colada", "Piña colada", "Piña Colada", "Piña colada", "Пина колада"],
  ["Whisky Sour", "Whisky Sour", "Whisky sour", "Whisky Sour", "Whisky sour", "Виски сауэр"],
  ["Amaretto Sour", "Amaretto Sour", "Amaretto sour", "Amaretto Sour", "Amaretto sour", "Амаретто сауэр"],
  ["Tequila Sunrise", "Tequila Sunrise", "Tequila sunrise", "Tequila Sunrise", "Tequila sunrise", "Текила санрайз"],
  ["Sex on the Beach", "Sex on the Beach", "Sex on the Beach", "Sex on the Beach", "Sex on the Beach", "Секс на пляже"],
  ["Screwdriver", "Screwdriver", "Vodka orange", "Wodka Orange", "Vodka e arancia", "Отвёртка"],
  ["Destornillador", "Screwdriver", "Vodka orange", "Wodka Orange", "Vodka e arancia", "Отвёртка"],
  ["Bloody Mary", "Bloody Mary", "Bloody Mary", "Bloody Mary", "Bloody Mary", "Кровавая Мэри"],
  ["Caipirinha", "Caipirinha", "Caïpirinha", "Caipirinha", "Caipirinha", "Кайпиринья"],
  ["Caipiroska", "Caipiroska", "Caïpiroska", "Caipiroska", "Caipiroska", "Кайпироска"],
  ["Long Island Iced Tea", "Long Island Iced Tea", "Long Island Iced Tea", "Long Island Iced Tea", "Long Island Iced Tea", "Лонг-Айленд айс ти"],
  ["Long Island", "Long Island", "Long Island", "Long Island", "Long Island", "Лонг-Айленд"],
  ["Laguna Azul", "Blue Lagoon", "Lagon bleu", "Blaue Lagune", "Laguna blu", "Голубая лагуна"],
  ["Orgasmo", "Orgasm", "Orgasme", "Orgasmus", "Orgasmo", "Оргазм"],
  ["Michelada", "Michelada", "Michelada", "Michelada", "Michelada", "Мичелада"],
  ["Chelada", "Chelada", "Chelada", "Chelada", "Chelada", "Челада"],
  ["Tinto de Verano", "Summer Red Wine Spritzer", "Rouge d’été", "Sommer-Rotweinschorle", "Vino rosso d’estate", "Тинто де верано"],
  ["Sangría", "Sangria", "Sangria", "Sangria", "Sangria", "Сангрия"],
  ["Limonada natural", "Fresh lemonade", "Citronnade maison", "Frische Limonade", "Limonata fresca", "Домашний лимонад"],
  ["Limonada", "Lemonade", "Citronnade", "Limonade", "Limonata", "Лимонад"],
  ["Ruso Blanco", "White Russian", "White Russian", "White Russian", "White Russian", "Белый русский"],
  ["Ruso Negro", "Black Russian", "Black Russian", "Black Russian", "Black Russian", "Чёрный русский"],

  // Botellas y bebidas con nombre común
  ["Whisky escocés de la casa", "House Scotch whisky", "Whisky écossais maison", "Scotch Whisky des Hauses", "Whisky scozzese della casa", "Шотландский виски бара"],
  ["Entre Ríos Vino Tinto", "Entre Ríos Red Wine", "Entre Ríos Vin rouge", "Entre Ríos Rotwein", "Entre Ríos Vino rosso", "Entre Ríos, красное вино"],
  ["Santa Cruz del Norte Ron Añejo", "Santa Cruz del Norte Aged Rum", "Santa Cruz del Norte Rhum vieux", "Santa Cruz del Norte Gereifter Rum", "Santa Cruz del Norte Rum invecchiato", "Santa Cruz del Norte, выдержанный ром"],
  ["Ron Eminente", "Eminente Rum", "Rhum Eminente", "Eminente Rum", "Rum Eminente", "Ром Eminente"],
  ["Vodka Krova", "Krova Vodka", "Vodka Krova", "Krova Wodka", "Vodka Krova", "Водка Krova"],
  ["Vino de la casa", "House wine", "Vin de la maison", "Hauswein", "Vino della casa", "Домашнее вино"],
  ["Vino reserva de la casa", "House reserve wine", "Vin réserve de la maison", "Reserva-Hauswein", "Vino riserva della casa", "Домашнее вино резерва"],
  ["Vino Nocturna", "Nocturna wine", "Vin Nocturna", "Nocturna Wein", "Vino Nocturna", "Вино Nocturna"],
  ["Vino blanco", "White wine", "Vin blanc", "Weißwein", "Vino bianco", "Белое вино"],
  ["Vino rosado", "Rosé wine", "Vin rosé", "Roséwein", "Vino rosato", "Розовое вино"],
  ["Cerveza importada", "Imported beer", "Bière importée", "Importbier", "Birra d’importazione", "Импортное пиво"],
  ["Cerveza", "Beer", "Bière", "Bier", "Birra", "Пиво"],
  ["Refresco de cola", "Cola", "Cola", "Cola", "Cola", "Кола"],
  ["Refresco de limón", "Lemon-lime soda", "Soda au citron", "Zitronenlimonade", "Gassosa al limone", "Лимонная газировка"],
  ["Refresco de naranja", "Orange soda", "Soda à l’orange", "Orangenlimonade", "Aranciata", "Апельсиновая газировка"],
  ["Agua", "Water", "Eau", "Wasser", "Acqua", "Вода"],
  ["Agua chica", "Small water", "Petite eau", "Kleines Wasser", "Acqua piccola", "Вода (малая)"],
  ["Agua con gas", "Sparkling water", "Eau gazeuse", "Sprudelwasser", "Acqua frizzante", "Газированная вода"],
  ["Fanta Naranja", "Fanta Orange", "Fanta Orange", "Fanta Orange", "Fanta Aranciata", "Fanta апельсин"],
  ["Energizante", "Energy drink", "Boisson énergisante", "Energydrink", "Energy drink", "Энергетик"],
  ["Vaper grande", "Large vape", "Grande vapoteuse", "Große Vape", "Vape grande", "Большой вейп"],
  ["Café", "Coffee", "Café", "Kaffee", "Caffè", "Кофе"],
  ["Café con leche", "Coffee with milk", "Café au lait", "Milchkaffee", "Caffellatte", "Кофе с молоком"],
  ["Té", "Tea", "Thé", "Tee", "Tè", "Чай"],

  // Picada, pizza y hamburguesa
  ["Tostones", "Fried green plantains", "Bananes vertes frites", "Frittierte Kochbananen", "Platani verdi fritti", "Жареные зелёные бананы"],
  ["Yuca frita", "Fried cassava", "Manioc frit", "Frittierter Maniok", "Manioca fritta", "Жареная маниока"],
  ["Chicharrones", "Pork cracklings", "Grattons de porc", "Schweinegrieben", "Ciccioli di maiale", "Свиные шкварки"],
  ["Mariquitas", "Plantain chips", "Chips de banane", "Bananenchips", "Chips di platano", "Банановые чипсы"],
  ["Queso", "Cheese", "Fromage", "Käse", "Formaggio", "Сыр"],
  ["Jamón", "Ham", "Jambon", "Schinken", "Prosciutto", "Ветчина"],
  ["Aceitunas", "Olives", "Olives", "Oliven", "Olive", "Оливки"],
  ["Croquetas", "Croquettes", "Croquettes", "Kroketten", "Crocchette", "Крокеты"],
  ["Papas fritas", "French fries", "Frites", "Pommes frites", "Patatine fritte", "Картофель фри"],
  ["Pizza pequeña", "Small pizza", "Petite pizza", "Kleine Pizza", "Pizza piccola", "Маленькая пицца"],
  ["Pizza mediana", "Medium pizza", "Pizza moyenne", "Mittlere Pizza", "Pizza media", "Средняя пицца"],
  ["Pizza grande", "Large pizza", "Grande pizza", "Große Pizza", "Pizza grande", "Большая пицца"],
  ["Mozzarella", "Mozzarella", "Mozzarella", "Mozzarella", "Mozzarella", "Моцарелла"],
  ["Pepperoni", "Pepperoni", "Pepperoni", "Peperoniwurst", "Salame piccante", "Пепперони"],
  ["Champiñones", "Mushrooms", "Champignons", "Champignons", "Funghi", "Шампиньоны"],
  ["Cebolla morada", "Red onion", "Oignon rouge", "Rote Zwiebel", "Cipolla rossa", "Красный лук"],
  ["Cebolla", "Onion", "Oignon", "Zwiebel", "Cipolla", "Лук"],
  ["Pimiento", "Bell pepper", "Poivron", "Paprika", "Peperone", "Сладкий перец"],
  ["Tomate", "Tomato", "Tomate", "Tomate", "Pomodoro", "Помидор"],
  ["Albahaca", "Basil", "Basilic", "Basilikum", "Basilico", "Базилик"],
  ["Bacon", "Bacon", "Bacon", "Bacon", "Bacon", "Бекон"],
  ["Piña", "Pineapple", "Ananas", "Ananas", "Ananas", "Ананас"],
  ["Maíz", "Corn", "Maïs", "Mais", "Mais", "Кукуруза"],
  ["Clásica", "Classic", "Classique", "Klassisch", "Classica", "Классический"],
  ["De pollo", "Chicken", "Au poulet", "Mit Hähnchen", "Di pollo", "С курицей"],
  ["De res", "Beef", "Au bœuf", "Mit Rind", "Di manzo", "С говядиной"],
  ["Carne extra", "Extra patty", "Steak en plus", "Extra-Patty", "Hamburger extra", "Ещё одна котлета"],
  ["Queso cheddar", "Cheddar", "Cheddar", "Cheddar", "Cheddar", "Чеддер"],
  ["Lechuga", "Lettuce", "Laitue", "Salat", "Lattuga", "Салат"],
  ["Pepinillos", "Pickles", "Cornichons", "Essiggurken", "Cetriolini", "Солёные огурчики"],
  ["Huevo frito", "Fried egg", "Œuf au plat", "Spiegelei", "Uovo fritto", "Жареное яйцо"],
  ["Aguacate", "Avocado", "Avocat", "Avocado", "Avocado", "Авокадо"],
  ["Salsa de la casa", "House sauce", "Sauce maison", "Haussauce", "Salsa della casa", "Фирменный соус"],

  // Ingredientes de las recetas
  ["Ron", "Rum", "Rhum", "Rum", "Rum", "Ром"],
  ["Ron blanco", "White rum", "Rhum blanc", "Weißer Rum", "Rum bianco", "Белый ром"],
  ["Ron dorado", "Gold rum", "Rhum ambré", "Goldener Rum", "Rum ambrato", "Золотой ром"],
  ["Ron oscuro", "Dark rum", "Rhum brun", "Dunkler Rum", "Rum scuro", "Тёмный ром"],
  ["Ron añejo", "Aged rum", "Rhum vieux", "Gereifter Rum", "Rum invecchiato", "Выдержанный ром"],
  ["Ginebra", "Gin", "Gin", "Gin", "Gin", "Джин"],
  ["Ginebra rosada", "Pink gin", "Gin rosé", "Pink Gin", "Gin rosa", "Розовый джин"],
  ["Vodka", "Vodka", "Vodka", "Wodka", "Vodka", "Водка"],
  ["Tequila", "Tequila", "Tequila", "Tequila", "Tequila", "Текила"],
  ["Whisky", "Whisky", "Whisky", "Whisky", "Whisky", "Виски"],
  ["Cachaça", "Cachaça", "Cachaça", "Cachaça", "Cachaça", "Кашаса"],
  ["Amaretto", "Amaretto", "Amaretto", "Amaretto", "Amaretto", "Амаретто"],
  ["Triple sec", "Triple sec", "Triple sec", "Triple Sec", "Triple sec", "Трипл-сек"],
  ["Marrasquino", "Maraschino", "Marasquin", "Maraschino", "Maraschino", "Мараскин"],
  ["Curaçao azul", "Blue curaçao", "Curaçao bleu", "Blue Curaçao", "Curaçao blu", "Голубой кюрасао"],
  ["Licor de melocotón", "Peach liqueur", "Liqueur de pêche", "Pfirsichlikör", "Liquore alla pesca", "Персиковый ликёр"],
  ["Licor de café", "Coffee liqueur", "Liqueur de café", "Kaffeelikör", "Liquore al caffè", "Кофейный ликёр"],
  ["Licor de naranja", "Orange liqueur", "Liqueur d’orange", "Orangenlikör", "Liquore all’arancia", "Апельсиновый ликёр"],
  ["Licor de menta", "Mint liqueur", "Liqueur de menthe", "Minzlikör", "Liquore alla menta", "Мятный ликёр"],
  ["Licor de coco", "Coconut liqueur", "Liqueur de coco", "Kokoslikör", "Liquore al cocco", "Кокосовый ликёр"],
  ["Crema irlandesa", "Irish cream", "Crème irlandaise", "Irish Cream", "Crema irlandese", "Ирландский сливочный ликёр"],
  ["Vermut seco", "Dry vermouth", "Vermouth sec", "Trockener Wermut", "Vermut secco", "Сухой вермут"],
  ["Vermut rojo", "Sweet red vermouth", "Vermouth rouge", "Roter Wermut", "Vermut rosso", "Красный вермут"],
  ["Vino tinto", "Red wine", "Vin rouge", "Rotwein", "Vino rosso", "Красное вино"],
  ["Cola", "Cola", "Cola", "Cola", "Cola", "Кола"],
  ["Soda", "Soda water", "Eau de Seltz", "Sodawasser", "Soda", "Содовая"],
  ["Tónica", "Tonic water", "Tonic", "Tonic Water", "Acqua tonica", "Тоник"],
  ["Agua tónica", "Tonic water", "Tonic", "Tonic Water", "Acqua tonica", "Тоник"],
  ["Ginger ale", "Ginger ale", "Ginger ale", "Ginger Ale", "Ginger ale", "Имбирный эль"],
  ["Hielo", "Ice", "Glaçons", "Eis", "Ghiaccio", "Лёд"],
  ["Hielo picado", "Crushed ice", "Glace pilée", "Crushed Ice", "Ghiaccio tritato", "Колотый лёд"],
  ["Hielo frappé", "Frappé ice", "Glace frappée", "Frappé-Eis", "Ghiaccio frappé", "Лёд фраппе"],
  ["Azúcar", "Sugar", "Sucre", "Zucker", "Zucchero", "Сахар"],
  ["Sirope de azúcar", "Sugar syrup", "Sirop de sucre", "Zuckersirup", "Sciroppo di zucchero", "Сахарный сироп"],
  ["Jarabe de azúcar", "Sugar syrup", "Sirop de sucre", "Zuckersirup", "Sciroppo di zucchero", "Сахарный сироп"],
  ["Jarabe de frambuesa", "Raspberry syrup", "Sirop de framboise", "Himbeersirup", "Sciroppo di lampone", "Малиновый сироп"],
  ["Granadina", "Grenadine", "Grenadine", "Grenadine", "Granatina", "Гренадин"],
  ["Miel", "Honey", "Miel", "Honig", "Miele", "Мёд"],
  ["Hierbabuena", "Spearmint", "Menthe verte", "Minze", "Menta", "Мята"],
  ["Menta", "Mint", "Menthe", "Minze", "Menta", "Мята"],
  ["Canela", "Cinnamon", "Cannelle", "Zimt", "Cannella", "Корица"],
  ["Lima", "Lime", "Citron vert", "Limette", "Lime", "Лайм"],
  ["Limón", "Lemon", "Citron", "Zitrone", "Limone", "Лимон"],
  ["Rodaja de limón", "Lemon slice", "Rondelle de citron", "Zitronenscheibe", "Fetta di limone", "Ломтик лимона"],
  ["Rodaja de lima", "Lime slice", "Rondelle de citron vert", "Limettenscheibe", "Fetta di lime", "Ломтик лайма"],
  ["Rodaja de naranja", "Orange slice", "Rondelle d’orange", "Orangenscheibe", "Fetta d’arancia", "Ломтик апельсина"],
  ["Naranja", "Orange", "Orange", "Orange", "Arancia", "Апельсин"],
  ["Manzana", "Apple", "Pomme", "Apfel", "Mela", "Яблоко"],
  ["Fresa", "Strawberry", "Fraise", "Erdbeere", "Fragola", "Клубника"],
  ["Fresas", "Strawberries", "Fraises", "Erdbeeren", "Fragole", "Клубника"],
  ["Frutos rojos", "Red berries", "Fruits rouges", "Rote Beeren", "Frutti rossi", "Красные ягоды"],
  ["Frutas", "Fruit", "Fruits", "Früchte", "Frutta", "Фрукты"],
  ["Pepino", "Cucumber", "Concombre", "Gurke", "Cetriolo", "Огурец"],
  ["Cereza", "Cherry", "Cerise", "Kirsche", "Ciliegia", "Вишня"],
  ["Crema de coco", "Coconut cream", "Crème de coco", "Kokoscreme", "Crema di cocco", "Кокосовые сливки"],
  ["Leche", "Milk", "Lait", "Milch", "Latte", "Молоко"],
  ["Leche condensada", "Condensed milk", "Lait concentré sucré", "Kondensmilch", "Latte condensato", "Сгущённое молоко"],
  ["Clara de huevo", "Egg white", "Blanc d’œuf", "Eiweiß", "Albume d’uovo", "Яичный белок"],
  ["Jugo de tomate", "Tomato juice", "Jus de tomate", "Tomatensaft", "Succo di pomodoro", "Томатный сок"],
  ["Jugo de piña", "Pineapple juice", "Jus d’ananas", "Ananassaft", "Succo d’ananas", "Ананасовый сок"],
  ["Jugo de naranja", "Orange juice", "Jus d’orange", "Orangensaft", "Succo d’arancia", "Апельсиновый сок"],
  ["Jugo de arándano", "Cranberry juice", "Jus de canneberge", "Cranberrysaft", "Succo di mirtillo rosso", "Клюквенный сок"],
  ["Jugo de limón", "Lemon juice", "Jus de citron", "Zitronensaft", "Succo di limone", "Лимонный сок"],
  ["Jugo de lima", "Lime juice", "Jus de citron vert", "Limettensaft", "Succo di lime", "Сок лайма"],
  ["Jugo de toronja", "Grapefruit juice", "Jus de pamplemousse", "Grapefruitsaft", "Succo di pompelmo", "Грейпфрутовый сок"],
  ["Jugo de mango", "Mango juice", "Jus de mangue", "Mangosaft", "Succo di mango", "Сок манго"],
  ["Jugo natural", "Fresh juice", "Jus frais", "Frischer Saft", "Succo fresco", "Свежевыжатый сок"],
  ["Sal", "Salt", "Sel", "Salz", "Sale", "Соль"],
  ["Sal en el borde", "Salted rim", "Bord givré au sel", "Salzrand", "Bordo di sale", "Солёная кромка"],
  ["Sal y pimienta", "Salt and pepper", "Sel et poivre", "Salz und Pfeffer", "Sale e pepe", "Соль и перец"],
  ["Pimienta", "Pepper", "Poivre", "Pfeffer", "Pepe", "Перец"],
  ["Salsa inglesa", "Worcestershire sauce", "Sauce Worcestershire", "Worcestersauce", "Salsa Worcestershire", "Вустерский соус"],
  ["Salsa picante", "Hot sauce", "Sauce piquante", "Scharfe Sauce", "Salsa piccante", "Острый соус"],
];

/* ---------- Descripciones, frase por frase ---------- */

const PHRASES: Row[] = [
  // Medidas y precios dentro de la descripción
  ["#% alc.", "#% ABV", "# % vol.", "# % Vol.", "#% vol.", "#% об."],
  ["Trago doble: # CUP.", "Double shot: # CUP", "Double dose : # CUP", "Doppelter Shot: # CUP", "Doppio: # CUP", "Двойная порция: # CUP"],
  ["También por copa: # CUP.", "Also by the glass: # CUP", "Aussi au verre : # CUP", "Auch im Glas: # CUP", "Anche al calice: # CUP", "Также бокалами: # CUP"],
  ["Trago de # ml.", "# ml shot", "Dose de # ml", "Shot mit # ml", "Bicchierino da # ml", "Порция # мл"],
  ["Trago de la casa.", "House shot", "Le shot de la maison", "Shot des Hauses", "Lo shot della casa", "Фирменный шот бара"],
  ["Botella de litro.", "One-litre bottle", "Bouteille d’un litre", "Literflasche", "Bottiglia da un litro", "Литровая бутылка"],
  ["Media botella, ideal para compartir.", "Half bottle, ideal for sharing", "Demi-bouteille, idéale à partager", "Halbe Flasche, ideal zum Teilen", "Mezza bottiglia, ideale da condividere", "Половина бутылки, удобно на компанию"],
  ["Botella gigante de # litros con su balancín.", "Giant #-litre bottle with its pouring cradle", "Bouteille géante de # litres avec sa balancelle", "Riesenflasche mit # Litern und Schwenkständer", "Bottiglia gigante da # litri con il suo dondolo", "Гигантская бутылка # л с подставкой-качалкой"],

  // Whiskies
  ["Whisky escocés blended, suave y equilibrado.", "Smooth, balanced blended Scotch whisky", "Whisky écossais blended, doux et équilibré", "Milder, ausgewogener Blended Scotch Whisky", "Whisky scozzese blended, morbido ed equilibrato", "Мягкий и сбалансированный купажированный шотландский виски"],
  ["Whisky escocés blended de # años, en botella de cerámica.", "Blended Scotch whisky aged # years, in a ceramic bottle", "Whisky écossais blended de # ans, en bouteille de céramique", "Blended Scotch Whisky, # Jahre, in der Keramikflasche", "Whisky scozzese blended di # anni, in bottiglia di ceramica", "Купажированный шотландский виски, #y, в керамической бутылке"],
  ["Whisky escocés blended de # años, en botella de porcelana.", "Blended Scotch whisky aged # years, in a porcelain bottle", "Whisky écossais blended de # ans, en bouteille de porcelaine", "Blended Scotch Whisky, # Jahre, in der Porzellanflasche", "Whisky scozzese blended di # anni, in bottiglia di porcellana", "Купажированный шотландский виски, #y, в фарфоровой бутылке"],
  ["Whisky escocés blended de # años.", "Blended Scotch whisky aged # years", "Whisky écossais blended de # ans", "Blended Scotch Whisky, # Jahre", "Whisky scozzese blended di # anni", "Купажированный шотландский виски, #y"],
  ["Whisky escocés blended.", "Blended Scotch whisky", "Whisky écossais blended", "Blended Scotch Whisky", "Whisky scozzese blended", "Купажированный шотландский виски"],
  ["Whisky escocés blended, más ahumado e intenso.", "Blended Scotch whisky, smokier and more intense", "Whisky écossais blended, plus fumé et intense", "Blended Scotch Whisky, rauchiger und intensiver", "Whisky scozzese blended, più affumicato e intenso", "Купажированный шотландский виски, более дымный и насыщенный"],
  ["Whisky escocés blended, cremoso y con miel.", "Blended Scotch whisky, creamy with a touch of honey", "Whisky écossais blended, crémeux et miellé", "Blended Scotch Whisky, cremig mit Honignote", "Whisky scozzese blended, cremoso e con note di miele", "Купажированный шотландский виски, сливочный, с нотой мёда"],
  ["Whisky blended con maltas escocesas.", "Whisky blended with Scotch malts", "Whisky blended aux malts écossais", "Blended Whisky mit schottischen Malts", "Whisky blended con malti scozzesi", "Купажированный виски на шотландских солодах"],
  ["Whisky escocés de # años, Special Reserve.", "Scotch whisky aged # years, Special Reserve", "Whisky écossais de # ans, Special Reserve", "Scotch Whisky, # Jahre, Special Reserve", "Whisky scozzese di # anni, Special Reserve", "Шотландский виски, #y, Special Reserve"],
  ["Whisky escocés de # años.", "Scotch whisky aged # years", "Whisky écossais de # ans", "Scotch Whisky, # Jahre", "Whisky scozzese di # anni", "Шотландский виски, #y"],
  ["Whisky escocés suave y redondo.", "Smooth, rounded Scotch whisky", "Whisky écossais doux et rond", "Milder, runder Scotch Whisky", "Whisky scozzese morbido e rotondo", "Мягкий округлый шотландский виски"],
  ["Una mezcla de nuestras reservas más raras.", "A blend of our rarest reserves", "Un assemblage de nos réserves les plus rares", "Eine Mischung unserer seltensten Reserven", "Una miscela delle nostre riserve più rare", "Купаж из самых редких запасов"],
  ["Single malt escocés de las Highlands, # años.", "Highland single malt Scotch aged # years", "Single malt écossais des Highlands, # ans", "Single Malt Scotch aus den Highlands, # Jahre", "Single malt scozzese delle Highlands, # anni", "Шотландский односолодовый виски из Хайленда, #y"],
  ["Single malt escocés de Speyside, # años.", "Speyside single malt Scotch aged # years", "Single malt écossais du Speyside, # ans", "Single Malt Scotch aus der Speyside, # Jahre", "Single malt scozzese dello Speyside, # anni", "Шотландский односолодовый виски из Спейсайда, #y"],
  ["Single malt escocés de Speyside.", "Speyside single malt Scotch", "Single malt écossais du Speyside", "Single Malt Scotch aus der Speyside", "Single malt scozzese dello Speyside", "Шотландский односолодовый виски из Спейсайда"],
  ["Single malt escocés elegido por veinte maestros.", "Single malt Scotch chosen by twenty whisky experts", "Single malt écossais choisi par vingt maîtres", "Single Malt Scotch, ausgewählt von zwanzig Whiskyexperten", "Single malt scozzese scelto da venti maestri", "Шотландский односолодовый виски, выбранный двадцатью мастерами"],
  ["Single malt escocés de # años.", "Single malt Scotch aged # years", "Single malt écossais de # ans", "Single Malt Scotch, # Jahre", "Single malt scozzese di # anni", "Шотландский односолодовый виски, #y"],
  ["Single malt escocés.", "Single malt Scotch", "Single malt écossais", "Single Malt Scotch", "Single malt scozzese", "Шотландский односолодовый виски"],
  ["Single malt escocés, terminado en roble francés.", "Single malt Scotch finished in French oak", "Single malt écossais, fini en fût de chêne français", "Single Malt Scotch, Finish in französischer Eiche", "Single malt scozzese, affinato in rovere francese", "Шотландский односолодовый виски с финишем во французском дубе"],
  ["Whiskey irlandés, triple destilado y suave.", "Smooth, triple-distilled Irish whiskey", "Whiskey irlandais, triple distillation, doux", "Milder, dreifach destillierter Irish Whiskey", "Whiskey irlandese, tripla distillazione, morbido", "Мягкий ирландский виски тройной дистилляции"],
  ["Whiskey irlandés en barricas doblemente tostadas.", "Irish whiskey aged in double-charred barrels", "Whiskey irlandais en fûts doublement brûlés", "Irish Whiskey aus doppelt ausgebrannten Fässern", "Whiskey irlandese in botti a doppia tostatura", "Ирландский виски из дважды обожжённых бочек"],
  ["Tennessee whiskey filtrado dos veces en carbón de arce.", "Tennessee whiskey, twice mellowed through maple charcoal", "Tennessee whiskey filtré deux fois au charbon d’érable", "Tennessee Whiskey, zweimal durch Ahornholzkohle gefiltert", "Tennessee whiskey filtrato due volte su carbone d’acero", "Теннессийский виски, дважды фильтрованный через кленовый уголь"],
  ["Tennessee whiskey.", "Tennessee whiskey", "Tennessee whiskey", "Tennessee Whiskey", "Tennessee whiskey", "Теннессийский виски"],
  ["Old No. 7.", "Old No. #", "Old No. #", "Old No. #", "Old No. #", "Old No. #"],
  ["Tennessee whiskey, edición Master Distiller.", "Tennessee whiskey, Master Distiller edition", "Tennessee whiskey, édition Master Distiller", "Tennessee Whiskey, Master Distiller Edition", "Tennessee whiskey, edizione Master Distiller", "Теннессийский виски, выпуск Master Distiller"],
  ["Tennessee whiskey de un solo barril.", "Single barrel Tennessee whiskey", "Tennessee whiskey d’un seul fût", "Tennessee Whiskey aus einem einzigen Fass", "Tennessee whiskey da una sola botte", "Теннессийский виски из одной бочки"],
  ["Bourbon de Kentucky.", "Kentucky bourbon", "Bourbon du Kentucky", "Kentucky Bourbon", "Bourbon del Kentucky", "Бурбон из Кентукки"],
  ["Whisky canadiense blended.", "Blended Canadian whisky", "Whisky canadien blended", "Blended Canadian Whisky", "Whisky canadese blended", "Купажированный канадский виски"],

  // Rones
  ["Ron cubano premium.", "Premium Cuban rum", "Rhum cubain premium", "Kubanischer Premium-Rum", "Rum cubano premium", "Кубинский ром премиум-класса"],
  ["Tradición, sabor y autenticidad.", "Tradition, flavour and authenticity", "Tradition, saveur et authenticité", "Tradition, Geschmack und Authentizität", "Tradizione, sapore e autenticità", "Традиция, вкус и подлинность"],
  ["Ron añejo cubano de sabor suave.", "Smooth aged Cuban rum", "Rhum vieux cubain au goût doux", "Gereifter kubanischer Rum, mild im Geschmack", "Rum cubano invecchiato dal gusto morbido", "Выдержанный кубинский ром с мягким вкусом"],
  ["Ron cubano envejecido en barricas de roble.", "Cuban rum aged in oak barrels", "Rhum cubain vieilli en fûts de chêne", "Kubanischer Rum, in Eichenfässern gereift", "Rum cubano invecchiato in botti di rovere", "Кубинский ром, выдержанный в дубовых бочках"],
  ["Tradición, calidad y sabor único.", "Tradition, quality and a unique flavour", "Tradition, qualité et saveur unique", "Tradition, Qualität und einzigartiger Geschmack", "Tradizione, qualità e sapore unico", "Традиция, качество и неповторимый вкус"],
  ["El ron fundacional, añejado # años.", "The founding rum, aged # years", "Le rhum fondateur, vieilli # ans", "Der Gründungsrum, # Jahre gereift", "Il rum fondativo, invecchiato # anni", "Тот самый первый ром, выдержка #y"],
  ["Ron ligero cubano de # años, caña de azúcar y roble.", "Light Cuban rum aged # years, sugar cane and oak", "Rhum léger cubain de # ans, canne à sucre et chêne", "Leichter kubanischer Rum, # Jahre, Zuckerrohr und Eiche", "Rum cubano leggero di # anni, canna da zucchero e rovere", "Лёгкий кубинский ром, #y, сахарный тростник и дуб"],
  ["Ron de gran tradición cubana.", "Rum with a great Cuban tradition", "Rhum de grande tradition cubaine", "Rum mit großer kubanischer Tradition", "Rum di grande tradizione cubana", "Ром с богатой кубинской традицией"],
  ["Selección de Maestros.", "Selección de Maestros", "Selección de Maestros", "Selección de Maestros", "Selección de Maestros", "Selección de Maestros"],
  ["Ron del Oriente cubano.", "Rum from eastern Cuba", "Rhum de l’est de Cuba", "Rum aus dem Osten Kubas", "Rum dell’oriente cubano", "Ром с востока Кубы"],
  ["Ron de origen cubano.", "Rum of Cuban origin", "Rhum d’origine cubaine", "Rum kubanischer Herkunft", "Rum di origine cubana", "Ром кубинского происхождения"],
  ["Ron añejo, denominación de origen protegida.", "Aged rum with protected designation of origin", "Rhum vieux, appellation d’origine protégée", "Gereifter Rum mit geschützter Ursprungsbezeichnung", "Rum invecchiato a denominazione di origine protetta", "Выдержанный ром с защищённым наименованием по происхождению"],
  ["Ron blanco cubano, ideal para mojitos y daiquiris.", "White Cuban rum, ideal for mojitos and daiquiris", "Rhum blanc cubain, idéal pour mojitos et daïquiris", "Weißer kubanischer Rum, ideal für Mojitos und Daiquiris", "Rum bianco cubano, ideale per mojito e daiquiri", "Белый кубинский ром, идеален для мохито и дайкири"],
  ["Ron cubano con notas ahumadas.", "Cuban rum with smoky notes", "Rhum cubain aux notes fumées", "Kubanischer Rum mit rauchigen Noten", "Rum cubano con note affumicate", "Кубинский ром с дымными нотами"],
  ["Ron cubano especiado.", "Spiced Cuban rum", "Rhum cubain épicé", "Kubanischer Spiced Rum", "Rum cubano speziato", "Пряный кубинский ром"],
  ["Ron cubano de doble añejamiento.", "Double-aged Cuban rum", "Rhum cubain à double vieillissement", "Doppelt gereifter kubanischer Rum", "Rum cubano a doppio invecchiamento", "Кубинский ром двойной выдержки"],
  ["Gran reserva cubana de # años.", "Cuban gran reserva aged # years", "Grande réserve cubaine de # ans", "Kubanische Gran Reserva, # Jahre", "Gran riserva cubana di # anni", "Кубинская гран-резерва, #y"],
  ["Ron cubano de edición especial.", "Special edition Cuban rum", "Rhum cubain en édition spéciale", "Kubanischer Rum, Sonderedition", "Rum cubano in edizione speciale", "Кубинский ром, специальный выпуск"],
  ["Ron cubano de Santo Domingo, Villa Clara.", "Cuban rum from Santo Domingo, Villa Clara", "Rhum cubain de Santo Domingo, Villa Clara", "Kubanischer Rum aus Santo Domingo, Villa Clara", "Rum cubano di Santo Domingo, Villa Clara", "Кубинский ром из Санто-Доминго, Вилья-Клара"],
  ["Ron cubano extra añejo.", "Extra-aged Cuban rum", "Rhum cubain extra-vieux", "Kubanischer Rum, extra lang gereift", "Rum cubano extra invecchiato", "Кубинский ром экстра-выдержки"],
  ["Ron cubano extra añejo de edición especial.", "Extra-aged Cuban rum, special edition", "Rhum cubain extra-vieux, édition spéciale", "Kubanischer Rum, extra lang gereift, Sonderedition", "Rum cubano extra invecchiato in edizione speciale", "Кубинский ром экстра-выдержки, специальный выпуск"],
  ["Ron cubano de # años.", "Cuban rum aged # years", "Rhum cubain de # ans", "Kubanischer Rum, # Jahre", "Rum cubano di # anni", "Кубинский ром, #y"],
  ["Ron cubano de # años, en caja de madera.", "Cuban rum aged # years, in a wooden box", "Rhum cubain de # ans, en coffret de bois", "Kubanischer Rum, # Jahre, in der Holzkiste", "Rum cubano di # anni, in cassetta di legno", "Кубинский ром, #y, в деревянной коробке"],
  ["Edición conmemorativa de los # años de Santiago de Cuba.", "Commemorative edition for the #th anniversary of Santiago de Cuba", "Édition commémorative des # ans de Santiago de Cuba", "Jubiläumsedition zu # Jahren Santiago de Cuba", "Edizione commemorativa dei # anni di Santiago de Cuba", "Юбилейный выпуск: #y городу Сантьяго-де-Куба"],
  ["Ron cubano de la región central de Cuba.", "Cuban rum from central Cuba", "Rhum cubain du centre de Cuba", "Kubanischer Rum aus Zentralkuba", "Rum cubano della regione centrale di Cuba", "Кубинский ром из центральной части Кубы"],
  ["Ron blanco.", "White rum", "Rhum blanc", "Weißer Rum", "Rum bianco", "Белый ром"],
  ["Ron cubano terminado en barricas de vino Sauternes.", "Cuban rum finished in Sauternes wine casks", "Rhum cubain fini en fûts de Sauternes", "Kubanischer Rum mit Finish in Sauternes-Fässern", "Rum cubano affinato in botti di Sauternes", "Кубинский ром с финишем в бочках из-под сотерна"],
  ["Ron dominicano premium.", "Premium Dominican rum", "Rhum dominicain premium", "Dominikanischer Premium-Rum", "Rum dominicano premium", "Доминиканский ром премиум-класса"],
  ["Ron agrícola de Martinica, añada #.", "Agricole rum from Martinique, # vintage", "Rhum agricole de Martinique, millésime #", "Rhum Agricole aus Martinique, Jahrgang #", "Rum agricolo della Martinica, annata #", "Сельскохозяйственный ром с Мартиники, урожай # года"],
  ["Ron con caramelo y coco.", "Rum with caramel and coconut", "Rhum au caramel et à la noix de coco", "Rum mit Karamell und Kokos", "Rum con caramello e cocco", "Ром с карамелью и кокосом"],
  ["Ron de Costa Rica de # años.", "Costa Rican rum aged # years", "Rhum du Costa Rica de # ans", "Rum aus Costa Rica, # Jahre", "Rum della Costa Rica di # anni", "Ром из Коста-Рики, #y"],
  ["Ron dominicano añejo.", "Aged Dominican rum", "Rhum vieux dominicain", "Gereifter dominikanischer Rum", "Rum dominicano invecchiato", "Выдержанный доминиканский ром"],
  ["Ron blanco dominicano premium.", "Premium white Dominican rum", "Rhum blanc dominicain premium", "Weißer dominikanischer Premium-Rum", "Rum bianco dominicano premium", "Белый доминиканский ром премиум-класса"],
  ["Ron blanco cubano.", "White Cuban rum", "Rhum blanc cubain", "Weißer kubanischer Rum", "Rum bianco cubano", "Белый кубинский ром"],
  ["Ron cubano de edición limitada, colección Tributo #.", "Limited edition Cuban rum, Tributo # collection", "Rhum cubain en édition limitée, collection Tributo #", "Kubanischer Rum, limitierte Edition, Kollektion Tributo #", "Rum cubano in edizione limitata, collezione Tributo #", "Кубинский ром, лимитированный выпуск, коллекция Tributo #"],
  ["Ron cubano de edición limitada, colección Tributo #, en caja de madera.", "Limited edition Cuban rum, Tributo # collection, in a wooden box", "Rhum cubain en édition limitée, collection Tributo #, en coffret de bois", "Kubanischer Rum, limitierte Edition, Kollektion Tributo #, in der Holzkiste", "Rum cubano in edizione limitata, collezione Tributo #, in cassetta di legno", "Кубинский ром, лимитированный выпуск, коллекция Tributo #, в деревянной коробке"],

  // Vodkas y ginebras
  ["Vodka.", "Vodka", "Vodka", "Wodka", "Vodka", "Водка"],
  ["Vodka polaco de centeno.", "Polish rye vodka", "Vodka polonaise de seigle", "Polnischer Roggenwodka", "Vodka polacca di segale", "Польская ржаная водка"],
  ["Vodka francés destilado de uva.", "French vodka distilled from grapes", "Vodka française distillée à partir de raisin", "Französischer Wodka aus Trauben", "Vodka francese distillata dall’uva", "Французская водка из винограда"],
  ["Vodka francés de uva con sabor a manzana verde.", "French grape vodka with green apple flavour", "Vodka française de raisin, saveur pomme verte", "Französischer Traubenwodka mit grünem Apfel", "Vodka francese d’uva al gusto di mela verde", "Французская виноградная водка со вкусом зелёного яблока"],
  ["Vodka francés de uva con sabor a frutos rojos.", "French grape vodka with red berry flavour", "Vodka française de raisin, saveur fruits rouges", "Französischer Traubenwodka mit roten Beeren", "Vodka francese d’uva al gusto di frutti rossi", "Французская виноградная водка со вкусом красных ягод"],
  ["Vodka francés de uva con sabor a mango.", "French grape vodka with mango flavour", "Vodka française de raisin, saveur mangue", "Französischer Traubenwodka mit Mango", "Vodka francese d’uva al gusto di mango", "Французская виноградная водка со вкусом манго"],
  ["Vodka francés de uva con sabor a piña.", "French grape vodka with pineapple flavour", "Vodka française de raisin, saveur ananas", "Französischer Traubenwodka mit Ananas", "Vodka francese d’uva al gusto di ananas", "Французская виноградная водка со вкусом ананаса"],
  ["Vodka francés de uva con sabor a melocotón.", "French grape vodka with peach flavour", "Vodka française de raisin, saveur pêche", "Französischer Traubenwodka mit Pfirsich", "Vodka francese d’uva al gusto di pesca", "Французская виноградная водка со вкусом персика"],
  ["Vodka francés de uva con sabor a coco.", "French grape vodka with coconut flavour", "Vodka française de raisin, saveur noix de coco", "Französischer Traubenwodka mit Kokos", "Vodka francese d’uva al gusto di cocco", "Французская виноградная водка со вкусом кокоса"],
  ["Vodka sueco con sabor a frambuesa.", "Swedish vodka with raspberry flavour", "Vodka suédoise, saveur framboise", "Schwedischer Wodka mit Himbeere", "Vodka svedese al gusto di lampone", "Шведская водка со вкусом малины"],
  ["Vodka sueco con sabor a vainilla.", "Swedish vodka with vanilla flavour", "Vodka suédoise, saveur vanille", "Schwedischer Wodka mit Vanille", "Vodka svedese al gusto di vaniglia", "Шведская водка со вкусом ванили"],
  ["Ginebra de Londres con sabor a fresa.", "London gin with strawberry flavour", "Gin de Londres, saveur fraise", "Londoner Gin mit Erdbeere", "Gin di Londra al gusto di fragola", "Лондонский джин со вкусом клубники"],

  // Tequilas
  ["Tequila #% agave azul.", "#% blue agave tequila", "Tequila # % agave bleu", "Tequila aus # % blauer Agave", "Tequila #% agave blu", "Текила из #% голубой агавы"],
  ["Tequila #% agave de los Altos de Jalisco.", "#% agave tequila from the Jalisco Highlands", "Tequila # % agave des Altos de Jalisco", "Tequila aus # % Agave aus dem Hochland von Jalisco", "Tequila #% agave degli Altos de Jalisco", "Текила из #% агавы с нагорья Халиско"],
  ["Tequila mexicano.", "Mexican tequila", "Tequila mexicaine", "Mexikanischer Tequila", "Tequila messicana", "Мексиканская текила"],
  ["Tequila #% agave.", "#% agave tequila", "Tequila # % agave", "Tequila aus # % Agave", "Tequila #% agave", "Текила из #% агавы"],
  ["Tequila en botella tallada como un diamante.", "Tequila in a bottle cut like a diamond", "Tequila en bouteille taillée comme un diamant", "Tequila in einer wie ein Diamant geschliffenen Flasche", "Tequila in una bottiglia sfaccettata come un diamante", "Текила в бутылке, огранённой как бриллиант"],
  ["Crema de fresa con tequila.", "Strawberry cream liqueur with tequila", "Crème de fraise à la tequila", "Erdbeercremelikör mit Tequila", "Crema di fragola con tequila", "Клубничный сливочный ликёр с текилой"],
  ["Tequila #% agave premium.", "Premium #% agave tequila", "Tequila premium # % agave", "Premium-Tequila aus # % Agave", "Tequila premium #% agave", "Премиальная текила из #% агавы"],
  ["Tequila #% agave reposado.", "#% agave reposado tequila", "Tequila reposado # % agave", "Tequila Reposado aus # % Agave", "Tequila reposado #% agave", "Текила репосадо из #% агавы"],

  // Licores, brandis y cremas
  ["Licor de avellana italiano.", "Italian hazelnut liqueur", "Liqueur italienne de noisette", "Italienischer Haselnusslikör", "Liquore italiano alla nocciola", "Итальянский ореховый ликёр"],
  ["Licor italiano de amaretto.", "Italian amaretto liqueur", "Liqueur italienne d’amaretto", "Italienischer Amaretto-Likör", "Liquore italiano all’amaretto", "Итальянский ликёр амаретто"],
  ["Licor de frambuesa negra.", "Black raspberry liqueur", "Liqueur de framboise noire", "Likör aus schwarzen Himbeeren", "Liquore al lampone nero", "Ликёр из чёрной малины"],
  ["Licor alemán de # hierbas.", "German liqueur made with # herbs", "Liqueur allemande aux # plantes", "Deutscher Likör aus # Kräutern", "Liquore tedesco a base di # erbe", "Немецкий ликёр на # травах"],
  ["Coñac francés.", "French cognac", "Cognac français", "Französischer Cognac", "Cognac francese", "Французский коньяк"],
  ["Coñac francés extra añejo.", "Extra-aged French cognac", "Cognac français extra-vieux", "Französischer Cognac, extra lang gereift", "Cognac francese extra invecchiato", "Французский коньяк экстра-выдержки"],
  ["Brandy V.S.O.P.", "V.S.O.P. brandy", "Brandy V.S.O.P.", "V.S.O.P. Brandy", "Brandy V.S.O.P.", "Бренди V.S.O.P."],
  ["Crema de orujo gallega.", "Galician orujo cream liqueur", "Crème de marc de Galice", "Galicischer Tresterlikör mit Sahne", "Crema di orujo galiziana", "Галисийский сливочный ликёр орухо"],

  // Vinos y espumosos
  ["Vino tinto.", "Red wine", "Vin rouge", "Rotwein", "Vino rosso", "Красное вино"],
  ["Un vino, mil momentos.", "One wine, a thousand moments", "Un vin, mille moments", "Ein Wein, tausend Momente", "Un vino, mille momenti", "Одно вино — тысяча мгновений"],
  ["Vino tinto de reserva.", "Reserve red wine", "Vin rouge de réserve", "Reserva-Rotwein", "Vino rosso riserva", "Красное вино резерва"],
  ["Vino de Viñedos Miller.", "Wine from Viñedos Miller", "Vin de Viñedos Miller", "Wein von Viñedos Miller", "Vino di Viñedos Miller", "Вино от Viñedos Miller"],
  ["Champagne francés Brut Impérial.", "French champagne, Brut Impérial", "Champagne français Brut Impérial", "Französischer Champagner Brut Impérial", "Champagne francese Brut Impérial", "Французское шампанское Brut Impérial"],
  ["Cava español.", "Spanish cava", "Cava espagnol", "Spanischer Cava", "Cava spagnolo", "Испанская кава"],

  // Cervezas, refrescos y cigarros
  ["Cerveza cubana clara.", "Light Cuban lager", "Bière blonde cubaine", "Helles kubanisches Bier", "Birra chiara cubana", "Светлое кубинское пиво"],
  ["Pregunta por las marcas del día.", "Ask about today’s brands", "Demandez les marques du jour", "Frag nach den heutigen Marken", "Chiedi le marche del giorno", "Спросите, какие марки есть сегодня"],
  ["Bebida energética.", "Energy drink", "Boisson énergisante", "Energydrink", "Energy drink", "Энергетический напиток"],
  ["Agua natural.", "Still water", "Eau plate", "Stilles Wasser", "Acqua naturale", "Негазированная вода"],
  ["Agua con gas.", "Sparkling water", "Eau gazeuse", "Sprudelwasser", "Acqua frizzante", "Газированная вода"],
  ["Refresco de naranja.", "Orange soda", "Soda à l’orange", "Orangenlimonade", "Aranciata", "Апельсиновая газировка"],
  ["Cigarro electrónico desechable.", "Disposable e-cigarette", "Cigarette électronique jetable", "Einweg-E-Zigarette", "Sigaretta elettronica usa e getta", "Одноразовая электронная сигарета"],
  ["Cigarrillos.", "Cigarettes", "Cigarettes", "Zigaretten", "Sigarette", "Сигареты"],

  // Cócteles
  ["Fresco y clásico.", "Fresh and classic", "Frais et classique", "Frisch und klassisch", "Fresco e classico", "Свежий и классический"],
  ["Sencillo y refrescante.", "Simple and refreshing", "Simple et rafraîchissant", "Einfach und erfrischend", "Semplice e rinfrescante", "Простой и освежающий"],
  ["Clásico, seco y elegante.", "Classic, dry and elegant", "Classique, sec et élégant", "Klassisch, trocken und elegant", "Classico, secco ed elegante", "Классический, сухой и элегантный"],
  ["Suave, frutal y con espuma.", "Smooth, fruity and foamy", "Doux, fruité et mousseux", "Mild, fruchtig und mit Schaum", "Morbido, fruttato e con schiuma", "Мягкий, фруктовый, с пенкой"],
  ["Fresco y aromático.", "Fresh and aromatic", "Frais et aromatique", "Frisch und aromatisch", "Fresco e aromatico", "Свежий и ароматный"],
  ["Fresco, ligero y cítrico.", "Fresh, light and citrusy", "Frais, léger et citronné", "Frisch, leicht und zitronig", "Fresco, leggero e agrumato", "Свежий, лёгкий и цитрусовый"],
  ["Ginebra con tónica, fresco y cítrico.", "Gin and tonic, fresh and citrusy", "Gin et tonic, frais et citronné", "Gin mit Tonic, frisch und zitronig", "Gin e tonica, fresco e agrumato", "Джин с тоником, свежий и цитрусовый"],
  ["Frutal y burbujeante.", "Fruity and bubbly", "Fruité et pétillant", "Fruchtig und prickelnd", "Fruttato e frizzante", "Фруктовый и игристый"],
  ["El clásico con borde de sal.", "The classic with a salted rim", "Le classique au bord givré de sel", "Der Klassiker mit Salzrand", "Il classico con il bordo di sale", "Классика с солёной кромкой"],
  ["El clásico cubano de El Floridita.", "The Cuban classic from El Floridita", "Le classique cubain d’El Floridita", "Der kubanische Klassiker aus dem El Floridita", "Il classico cubano di El Floridita", "Кубинская классика из бара «Эль Флоридита»"],
  ["Clásico cubano de los años 20.", "Cuban classic from the #s", "Classique cubain des années #", "Kubanischer Klassiker der #er-Jahre", "Classico cubano degli anni #", "Кубинская классика #-х годов"],
  ["El Bloody Mary cubano, con ron.", "The Cuban Bloody Mary, made with rum", "Le Bloody Mary cubain, au rhum", "Die kubanische Bloody Mary mit Rum", "Il Bloody Mary cubano, con rum", "Кубинская «Кровавая Мэри» с ромом"],
  ["Ron con cola, directo y sin vueltas.", "Rum and cola, plain and simple", "Rhum et cola, tout simplement", "Rum mit Cola, ganz ohne Schnickschnack", "Rum e cola, semplice e diretto", "Ром с колой, просто и без затей"],
  ["Ligero, cítrico y con burbujas.", "Light, citrusy and sparkling", "Léger, citronné et pétillant", "Leicht, zitronig und spritzig", "Leggero, agrumato e con le bollicine", "Лёгкий, цитрусовый, с пузырьками"],
  ["Cremosa y tropical.", "Creamy and tropical", "Crémeuse et tropicale", "Cremig und tropisch", "Cremosa e tropicale", "Сливочная и тропическая"],
  ["Ácido, suave y con espuma.", "Sour, smooth and foamy", "Acidulé, doux et mousseux", "Sauer, mild und mit Schaum", "Aspro, morbido e con schiuma", "Кислый, мягкий, с пенкой"],
  ["Dulce de almendra con un toque ácido.", "Sweet almond with a sour touch", "Douceur d’amande avec une pointe d’acidité", "Süße Mandel mit einer sauren Note", "Dolce di mandorla con un tocco aspro", "Сладкий миндаль с лёгкой кислинкой"],
  ["Un amanecer en el vaso.", "A sunrise in a glass", "Un lever de soleil dans le verre", "Ein Sonnenaufgang im Glas", "Un’alba nel bicchiere", "Рассвет в бокале"],
  ["Frutal y dulce.", "Fruity and sweet", "Fruité et sucré", "Fruchtig und süß", "Fruttato e dolce", "Фруктовый и сладкий"],
  ["Vodka con naranja: el Destornillador.", "Vodka and orange juice, plain and simple", "Vodka et jus d’orange, tout simplement", "Wodka mit Orangensaft: der Screwdriver", "Vodka e succo d’arancia: lo Screwdriver", "Водка с апельсиновым соком"],
  ["Picante y salado.", "Spicy and savoury", "Épicé et salé", "Scharf und salzig", "Piccante e sapido", "Острый и солёный"],
  ["El clásico de Brasil.", "The Brazilian classic", "Le classique du Brésil", "Der Klassiker aus Brasilien", "Il classico del Brasile", "Бразильская классика"],
  ["La caipirinha con vodka.", "A caipirinha made with vodka", "La caïpirinha à la vodka", "Die Caipirinha mit Wodka", "La caipirinha con la vodka", "Кайпиринья на водке"],
  ["Cinco destilados.", "Five spirits", "Cinq alcools", "Fünf Spirituosen", "Cinque distillati", "Пять крепких напитков"],
  ["Fuerte.", "Strong", "Fort", "Stark", "Forte", "Крепкий"],
  ["Azul, cítrico y refrescante.", "Blue, citrusy and refreshing", "Bleu, citronné et rafraîchissant", "Blau, zitronig und erfrischend", "Blu, agrumato e rinfrescante", "Голубой, цитрусовый и освежающий"],
  ["Cremoso y dulce.", "Creamy and sweet", "Crémeux et sucré", "Cremig und süß", "Cremoso e dolce", "Сливочный и сладкий"],
  ["Cerveza preparada, picante y salada.", "Spicy, salty beer cocktail", "Bière préparée, épicée et salée", "Biercocktail, scharf und salzig", "Birra preparata, piccante e salata", "Пивной коктейль, острый и солёный"],
  ["Cerveza con limón y sal.", "Beer with lemon and salt", "Bière au citron et au sel", "Bier mit Zitrone und Salz", "Birra con limone e sale", "Пиво с лимоном и солью"],
  ["Vino tinto fresquito.", "Chilled red wine", "Vin rouge bien frais", "Gut gekühlter Rotwein", "Vino rosso bello fresco", "Охлаждённое красное вино"],
  ["Vino con frutas, para compartir.", "Wine with fruit, for sharing", "Vin aux fruits, à partager", "Wein mit Früchten, zum Teilen", "Vino con frutta, da condividere", "Вино с фруктами на компанию"],
  ["Sin alcohol.", "Alcohol-free", "Sans alcool", "Alkoholfrei", "Analcolico", "Без алкоголя"],
];

const words = new Map(WORDS.map((r) => [norm(r[0]), r]));
const phrases = new Map(PHRASES.map((r) => [descKey(r[0]), r]));

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const word = (text: string, lang: Other): string | undefined => words.get(norm(text))?.[COLUMN[lang]];

/** 1 год, 2 года, 12 лет. */
function ruYears(n: number): string {
  const d = n % 10;
  const c = n % 100;
  if (d === 1 && c !== 11) return "год";
  return d >= 2 && d <= 4 && (c < 12 || c > 14) ? "года" : "лет";
}

/** «12 años» en un nombre: «12 Year Old», «12 ans», «12 Jahre»… */
const AGE: Record<Other, (n: string) => string> = {
  en: (n) => `${n} Year Old`,
  fr: (n) => `${n} ans`,
  de: (n) => `${n} Jahre`,
  it: (n) => `${n} anni`,
  ru: (n) => `${n} ${ruYears(Number(n))}`,
};
const BEER: Record<Other, (brand: string) => string> = {
  en: (b) => `${b} beer`,
  fr: (b) => `Bière ${b}`,
  de: (b) => `${b} Bier`,
  it: (b) => `Birra ${b}`,
  ru: (b) => `Пиво ${b}`,
};
const CRADLE: Record<Other, string> = { en: "with cradle", fr: "avec balancelle", de: "mit Schwenkständer", it: "con dondolo", ru: "с качалкой" };
const HALF: Record<Other, string> = { en: "half bottle", fr: "demi-bouteille", de: "halbe Flasche", it: "mezza bottiglia", ru: "половина" };

/** Nombre de un producto para mostrarlo. Por dentro (pedido, filtros, dibujos) se sigue usando el nombre en español. */
export function productName(name: string, lang: Lang): string {
  if (lang === "es" || !name) return name;
  const known = word(name, lang);
  if (known) return known;
  const mixed = name.match(/^(michelada|chelada|cerveza) (.+)$/i);
  if (mixed) return /^cerveza$/i.test(mixed[1]) ? BEER[lang](mixed[2]) : `${word(mixed[1], lang)} ${mixed[2]}`;
  return name
    .replace(/(\d+) años/gi, (_, n: string) => AGE[lang](n))
    .replace(/(\d+(?:,\d+)?) L(?![\p{L}\d])/gu, (_, n: string) => `${localNumber(n, lang)} ${lang === "ru" ? "л" : "L"}`)
    .replace(/\(litro\)/i, lang === "ru" ? "(1 л)" : "(1 L)")
    .replace(/\(balanc[ií]n\)/i, `(${CRADLE[lang]})`)
    .replace(/\(media\)/i, `(${HALF[lang]})`);
}

/** Una línea de la receta: «Ron blanco» o con cantidad, «50 ml de ron blanco». */
export function ingredientName(line: string, lang: Lang): string {
  if (lang === "es" || !line) return line;
  const known = word(line, lang);
  if (known) return known;
  const beer = line.match(/^cerveza (.+)$/i);
  if (beer) return BEER[lang](beer[1]);
  const m = line.trim().match(/^([\d.,/½¼¾]+)\s*(ml|cl|oz|g)?\.?\s+(?:de\s+)?(.+)$/i);
  const what = m ? word(m[3], lang) : undefined;
  if (!m || !what) return line;
  const unit = m[2] ? (lang === "ru" ? ({ ml: "мл", cl: "сл", oz: "унц.", g: "г" }[m[2].toLowerCase()] ?? m[2]) : m[2]) : "";
  return [localNumber(m[1], lang), unit, lang === "de" ? what : lowerFirst(what)].filter(Boolean).join(" ");
}

/** Descripción, frase por frase. Las frases que escribió el dueño y no están en la tabla salen como las escribió. */
export function productDescription(text: string, lang: Lang): string {
  if (lang === "es" || !text) return text;
  const parts: string[] = [];
  for (const piece of text.trim().split(/\.\s+/)) {
    // «Old No. 7» no son dos frases
    if (parts.length && /\bno$/i.test(parts[parts.length - 1])) parts[parts.length - 1] += `. ${piece}`;
    else parts.push(piece);
  }
  const out = parts.map((piece) => {
    const row = phrases.get(descKey(piece)) ?? phrases.get(descKey(`${piece}.`));
    if (!row) return piece.replace(/\.$/, "");
    const numbers = piece.match(NUMBER) ?? [];
    let i = 0;
    return row[COLUMN[lang]].replace(/#(y?)/g, (_, years: string) => {
      const n = numbers[i++] ?? "";
      return years ? `${n} ${ruYears(Number(n))}` : localNumber(n, lang);
    });
  });
  const joined = out.map((s) => (s.endsWith(".") ? s : `${s}.`)).join(" ");
  return /\.$/.test(text.trim()) ? joined : joined.replace(/\.$/, "");
}

/** La lista de lo armado: «2 Tostones, Queso» → «2 Fried green plantains, Cheese». */
export function nameList(text: string, lang: Lang): string {
  if (lang === "es" || !text) return text;
  return text
    .split(", ")
    .map((x) => {
      const m = x.match(/^(\d+) (.+)$/);
      return m && word(m[2], lang) ? `${m[1]} ${word(m[2], lang)}` : productName(x, lang);
    })
    .join(", ");
}
