<?php

namespace Database\Seeders;

use App\Models\Media;
use Illuminate\Database\Seeder;

class SynopsisSeeder extends Seeder
{
    public function run(): void
    {
        $synopses = [
            'Frieren: Beyond Journey\'s End' => 'Seorang penyihir elf berumur panjang menempuh perjalanan baru untuk memahami manusia setelah rekan seperjuangannya wafat.',
            'Dandadan' => 'Gadis yang percaya hantu dan pemuda yang percaya alien saling menantang, lalu sama-sama terseret ke urusan supernatural.',
            'Chainsaw Man' => 'Pemuda miskin yang terlilit utang menyatu dengan iblis peliharaannya dan direkrut menjadi pemburu iblis.',
            'Bocchi the Rock!' => 'Gadis pemalu yang jago gitar bergabung dengan sebuah band dan pelan-pelan belajar bergaul.',
            'SPY x FAMILY' => 'Agen rahasia, pembunuh bayaran, dan anak pembaca pikiran berpura-pura menjadi satu rumah tangga harmonis.',
            'Cowboy Bebop' => 'Para pemburu hadiah mengarungi tata surya dengan kapal tua sambil dikejar masa lalu masing-masing.',
            'Doraemon' => 'Robot kucing dari masa depan membantu seorang anak ceroboh dengan alat ajaib dari kantongnya.',
            'Detective Conan' => 'Detektif SMA yang tubuhnya mengecil akibat racun memecahkan kasus sambil memburu organisasi hitam.',
            'Berserk' => 'Pendekar berpedang raksasa memburu mantan sahabatnya di dunia kelam yang dipenuhi makhluk iblis.',
            'Sword Art Online' => 'Ribuan pemain terjebak dalam permainan realitas virtual, dan kematian di dalamnya berarti mati sungguhan.',
            'Attack on Titan' => 'Umat manusia berlindung di balik tembok tinggi dari raksasa pemakan orang, hingga seorang pemuda bersumpah membasmi mereka.',
            'Your Name' => 'Siswi desa dan siswa Tokyo mendadak bertukar tubuh, lalu berusaha saling menemukan.',
            'Steins;Gate' => 'Sekelompok anak muda tak sengaja menemukan cara mengirim pesan ke masa lalu dengan alat rakitan dari microwave.',
            'Mob Psycho 100' => 'Siswa SMP dengan kekuatan psikis luar biasa berusaha hidup normal sambil bekerja untuk cenayang gadungan.',
            'Vagabond' => 'Pemuda liar mengembara mengasah ilmu pedang demi menjadi yang terkuat di Jepang, berdasarkan kisah Miyamoto Musashi.',
            'Vinland Saga' => 'Anak prajurit Viking mengejar balas dendam atas kematian ayahnya, lalu mencari arti hidup tanpa kekerasan.',
            'Goodnight Punpun' => 'Kisah kelam pertumbuhan seorang anak yang digambarkan sebagai burung sederhana, dari masa kecil hingga dewasa.',
            '20th Century Boys' => 'Seorang pria mendapati sekte misterius menjalankan rencana kiamat yang meniru cerita karangannya semasa kecil.',
            'Blue Period' => 'Siswa berprestasi yang merasa hampa menemukan gairah melukis dan berjuang masuk universitas seni.',
            'Solo Leveling' => 'Pemburu terlemah memperoleh sistem misterius yang membuat kekuatannya terus bertambah tanpa batas.',
            'The Beginning After the End' => 'Seorang raja yang perkasa terlahir kembali sebagai bayi di dunia sihir dan mendapat kesempatan hidup kedua.',
            'Overlord' => 'Pemain game terjebak sebagai penyihir kerangka penguasa makam bersama para bawahannya yang kini hidup.',
            'The Apothecary Diaries' => 'Gadis ahli racikan obat yang bekerja di istana dalam memecahkan misteri dengan pengetahuannya tentang racun.',
            'First Love' => 'Dua orang yang pernah saling jatuh hati semasa remaja menjalani takdir terpisah selama puluhan tahun, terinspirasi lagu Utada Hikaru.',
            'Alice in Borderland' => 'Pemuda pecandu game terdampar di Tokyo yang kosong dan harus memenangkan permainan maut untuk bertahan hidup.',
            'MIU404' => 'Dua detektif berwatak bertolak belakang berpatroli dalam satu tim gerak cepat yang hanya punya 24 jam untuk tiap penyelidikan awal.',
            'Brush Up Life' => 'Wanita yang meninggal mendadak mengulang hidupnya dari bayi untuk mengumpulkan lebih banyak kebajikan.',
            'PiCNiC' => 'Para pasien rumah sakit jiwa berjalan di atas tembok untuk menyaksikan akhir dunia.',
            'Drawing Closer' => 'Pemuda yang divonis hidup setahun lagi bertemu gadis yang waktunya bahkan lebih singkat.',
            'In the Mood for Love' => 'Dua tetangga di Hong Kong tahun 1960-an menjadi dekat setelah curiga pasangan mereka berselingkuh.',
            'Perfect Blue' => 'Penyanyi idola yang beralih menjadi aktris diteror penguntit sampai sulit membedakan kenyataan dan ilusi.',
            'A Silent Voice' => 'Pemuda yang dulu merundung teman sekelasnya yang tunarungu berusaha menebus kesalahannya bertahun-tahun kemudian.',
        ];

        foreach ($synopses as $title => $synopsis) {
            Media::where('title', $title)->update(['synopsis' => $synopsis]);
        }
    }
}
