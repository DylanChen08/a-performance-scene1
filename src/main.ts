import { createApp } from 'vue';
import App from './App.vue';
import { performanceReporter } from './services/performanceReporter';
import './styles.css';

performanceReporter.start();

createApp(App).mount('#app');
