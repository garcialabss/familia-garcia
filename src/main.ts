// Ponto de entrada da app no build do Vite. A ordem dos imports é a ordem em que os scripts corriam
// no index.html antigo (cada import corre por inteiro antes do seguinte).
// Os ecrãs continuam por agora nos ficheiros .js da raiz (sem alterações), para ser possível voltar ao
// Pages a partir do ramo; a passagem deles para src/ui em TypeScript é feita aos poucos.
import '../config.js';
import './data/instalar';
import './ui/dinheiro-global';
import '../bg.js';
import '../logo.js';
import '../icons.js';
import '../repositorios.js';
import '../app.js';
import '../editor.js';
import '../extras.js';
