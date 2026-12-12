# Tunnetko minut?

Täysin maksuton, suomenkielinen ystäväkysely GitHub Pagesille ja Supabaselle. Käyttäjä luo 4–30 omaa monivalintakysymystä (2 tai 3 vastausta), jakaa yhden linkin ja ystävä näkee pisteensä viimeisen vastauksen jälkeen.

## Julkaisu noin 10 minuutissa

1. Luo ilmainen projekti osoitteessa [Supabase](https://supabase.com/dashboard). Avaa **SQL Editor**, luo uusi kysely, liitä siihen [supabase.sql](supabase.sql) ja paina **Run**.
2. Avaa Supabasessa **Project Settings → API**. Kopioi **Project URL** ja **anon public** -avain tiedostoon [config.js](config.js). Älä käytä `service_role`-avainta selaimessa.
3. Luo uusi GitHub-repository ja lataa tämän kansion kaikki tiedostot sinne. Commitoi myös `config.js`: anon-avain on julkinen selainavain ja SQL-tiedoston RLS-säännöt rajoittavat sen käyttöä.
4. GitHubissa avaa **Settings → Pages**, valitse **Deploy from a branch**, haara `main` ja kansio `/(root)`, ja tallenna. GitHub näyttää julkisen osoitteen hetken kuluttua.

## Rakenne

- `index.html` – sivun rakenne
- `styles.css` – responsiivinen ulkoasu
- `app.js` – kyselyn luonti, jako, ratkaiseminen ja pisteytys
- `supabase.sql` – tietokanta, rajoitteet ja RLS-suojaus
- `config.js` – omat Supabase-yhteystiedot

## Huomio tietosuojasta

Kyselyyn ei tarvitse kirjautua eikä sovellus kerää nimiä vastaajilta. Supabaseen tallennetaan vain anonyymi pistemäärä ja valitut vastausindeksit. Jos haluat poistaa kaiken, poista Supabase-projekti tai tyhjennä taulut Supabasen hallintapaneelista.
