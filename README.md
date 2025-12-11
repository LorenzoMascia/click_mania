# 🚀 Click Mania Extreme 🚀

Un gioco arcade frenetico dove devi cliccare il bersaglio mobile il più velocemente possibile prima che scada il tempo!

<img width="1346" height="761" alt="image" src="https://github.com/user-attachments/assets/9fafe221-8abe-4616-8c45-e1a3ecc6fa99" />

## 🎮 Gioca Ora

**[Gioca Online](https://lorenzomascia.github.io/click_mania/)**

## ✨ Caratteristiche

### Modalità di Gioco
- **Classic (60s)**: Modalità classica con 60 secondi di tempo
- **Sprint (30s)**: Partita rapida e intensa
- **Marathon (120s)**: Sessione estesa per veri campioni
- **Endless**: Gioca all'infinito senza limiti di tempo

### Sistema di Gioco
- **Sistema di Livelli**: Progredisci attraverso livelli sempre più difficili
- **Combo e Moltiplicatori**: Ottieni 5+ click consecutivi per attivare bonus moltiplicatore
- **Power-ups**: Raccogli oggetti speciali:
  - ⚡ Tempo Extra (+15 secondi)
  - 🔥 Moltiplicatore Bonus (+2x punteggio)
  - 💎 Punti Bonus (+50 punti)
  - ⭐ Combo Boost (+5 alla combo)

### Modalità Multiplayer
- **Sfide 1v1**: Competi contro avversari in partite veloci di 30 secondi
- **Sistema di Ranking**: Guadagna o perdi punti in base alle tue vittorie
- **Matchmaking**: Trova automaticamente avversari di livello simile

### Altre Funzionalità
- **Leaderboard Globale**: Confronta i tuoi punteggi migliori
- **Impostazioni Personalizzabili**:
  - Effetti sonori on/off
  - Vibrazione on/off
  - Livelli di difficoltà (Easy, Normal, Hard, Extreme)
- **Design Responsive**: Gioca su desktop, tablet o smartphone
- **Effetti Visivi**: Esplosioni, particelle e animazioni accattivanti

## 🎯 Come Giocare

1. Clicca il pulsante "START GAME" dal menu principale
2. Clicca il bersaglio mobile il più velocemente possibile
3. Accumula combo per aumentare il moltiplicatore
4. Raccogli i power-up per ottenere vantaggi
5. Completa 10 click per salire di livello
6. Raggiungi il punteggio più alto prima che scada il tempo!

## 🛠️ Tecnologie Utilizzate

- **HTML5**: Struttura della pagina
- **CSS3**: Styling e animazioni
- **JavaScript (Vanilla)**: Logica di gioco e interazioni
- **LocalStorage**: Salvataggio dati locali e leaderboard
- **Web Audio API**: Effetti sonori
- **Vibration API**: Feedback tattile

## 📱 Compatibilità

- Chrome/Edge (consigliato)
- Firefox
- Safari
- Dispositivi mobili (iOS/Android)

## 🚀 Installazione Locale

```bash
# Clona il repository
git clone https://github.com/LorenzoMascia/click_mania.git

# Entra nella directory
cd click_mania

# Apri index.html nel browser
# Oppure usa un server locale:
python -m http.server 8000
# Poi vai su http://localhost:8000
```

## 📝 Struttura del Progetto

```
click_mania/
├── index.html          # Pagina principale del gioco
├── script.js          # Logica di gioco e classi
├── styles.css         # Stili e animazioni
└── README.md          # Documentazione
```

## 🎨 Caratteristiche Tecniche

### Classi Principali

- **Settings**: Gestione delle impostazioni di gioco
- **ClickManiaGame**: Logica principale del gioco single-player
- **GameManager**: Gestione degli schermi e transizioni
- **MultiplayerGame**: Modalità multiplayer
- **OpponentBot**: AI per gli avversari nel multiplayer

### Meccaniche di Gioco

- Sistema di difficoltà progressiva con bersagli più piccoli
- Calcolo precisione basato su click riusciti vs mancati
- Sistema di salvataggio automatico dei punteggi
- Gestione pause e ripresa del gioco
- Prevenzione zoom su dispositivi mobili

## 🤝 Contribuire

I contributi sono benvenuti! Sentiti libero di:
1. Fare un fork del progetto
2. Creare un branch per la tua feature (`git checkout -b feature/AmazingFeature`)
3. Committare le modifiche (`git commit -m 'Add some AmazingFeature'`)
4. Pushare il branch (`git push origin feature/AmazingFeature`)
5. Aprire una Pull Request

## 📄 Licenza

Questo progetto è open source e disponibile sotto la licenza MIT.

## 👤 Autore

**Lorenzo Mascia**

- GitHub: [@LorenzoMascia](https://github.com/LorenzoMascia)

## 🎉 Ringraziamenti

Grazie a tutti coloro che hanno testato il gioco e fornito feedback!

---

**Divertiti a giocare!** 🎮✨
