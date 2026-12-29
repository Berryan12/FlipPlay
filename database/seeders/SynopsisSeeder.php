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
        ];

        foreach ($synopses as $title => $synopsis) {
            Media::where('title', $title)->update(['synopsis' => $synopsis]);
        }
    }
}
