
(function(root){
'use strict';
const D={},K=root.K;
D.steps=[['look','Parts'],['link','Connection'],['set','Settings'],['fall','Waterfall'],['rec','Recording'],['dec','Decoding']];
const lic=(p,t)=>'<a href="https://creativecommons.org/licenses/'+p+'/deed.uk" target="_blank" rel="noopener">'+t+'</a>',fd0='Photo: Alexander Neumann, <a href="https://github.com/fd0/hackrf-one-pictures" target="_blank" rel="noopener">public domain</a>, cropped',myr=r=>'Photo: Myriad-RF, project <a href="https://github.com/myriadrf/'+r+'" target="_blank" rel="noopener">'+r+'</a>',rpi='Photo: Raspberry Pi Ltd, <a href="https://github.com/raspberrypi/documentation" target="_blank" rel="noopener">documentation</a>, '+lic('by-sa/4.0','CC BY-SA 4.0');


const mh='Photo: <a href="https://github.com/portapack-mayhem/mayhem-firmware" target="_blank" rel="noopener">PortaPack Mayhem</a> project, <a href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noopener">GPL-3.0</a>, cropped';
D.hackrf={name:'HackRF One with a PortaPack screen',short:'HackRF One',what:'receiver with a screen, 1 MHz – 6 GHz',
 intro:'HackRF One with the PortaPack add-on: a screen, a wheel, buttons, a battery. It receives from 1 MHz to 6 GHz with 8 bits and also works without a laptop. In this course it only receives.',
 models:[['m','Model H2',{v:'h2'}],['m4','Model H4M',{v:'h4'}]],
 parts:[
  {id:'scr',n:'Screen',t:'A 3.2-inch touchscreen. At the top are the program name, the charge and the card, below are the fields and the waterfall.',w:'The glass is thinner than in a phone. Do not carry the device in a bag without a case.',q:'Where do you look at the waterfall without a laptop?'},
  {id:'whl',n:'Wheel',t:'Changes the selected value: frequency, gain, bandwidth. In the menu it moves between the items.',q:'What do you turn to change the selected number?'},
  {id:'btn',n:'Buttons',t:'The arrows move between the fields, the middle button selects.',q:'What do you use to move to the next field?'},
  {id:'pwr',n:'Power on',t:'H2: press the wheel to switch on, press it twice quickly to switch off. H4M: a separate switch on the case.',q:'What do you use to switch the device on?'},
  {id:'ant',n:'ANTENNA',t:'The antenna connector: SMA, 50 ohms. Change the antenna only when the device is off.',w:'No more than −5 dBm at the input: a stronger signal can damage the device.',q:'Where do you screw on the antenna?'},
  {id:'sd',n:'microSD',t:'A card for recordings, logs and apps. The recordings are in the CAPTURES folder. Insert it with the contacts facing the same way as the screen.',w:'Insert and remove the card when the device is off.',q:'Where are the recordings of the spectrum kept?'},
  {id:'rst',n:'RESET',t:'Restarts the device. It is also used to return from the HackRF mode to the menu.',q:'The device is in the HackRF mode and the screen does not respond. What do you press to bring the menu back?'},
  {id:'dfu',n:'DFU',t:'Needed to restore damaged firmware: hold the button while switching the device on.',w:'Not needed in class.',q:'The firmware is damaged. Which button do you hold while switching on?'},
  {id:'led',n:'3V3, 1V8, RF, USB',t:'The first three are lit when the power is fine. USB is lit when a laptop controls the device.',q:'Which indicators show that the power is fine?'},
  {id:'tx',n:'RX and TX',t:'RX means that the device is receiving, TX that it is transmitting.',w:'In class TX must stay dark. If it lights up, go back to the menu.',q:'Which indicator shows that the device is transmitting?'},
  {id:'usb',n:'USB',t:'Charges the battery and connects to a laptop. In the H2 it is micro-USB, in the H4M it is USB-C.',q:'Where do you connect the cable from the laptop?'},
  {id:'jk',n:'Headphones',t:'A 3.5 mm jack to listen to the received signal.',q:'Where do you connect headphones?'},
  {id:'clk',n:'CLKIN, CLKOUT',t:'Input and output of the 10 MHz clock when several devices work together.',w:'The connectors are the same as ANTENNA, but no antenna is screwed on here.',q:'Which connectors are easy to confuse with the antenna one?'}],
 inner:[{id:'i1',n:'Radio path',t:'Amplifiers, mixers and filters. The gold frame is the place for a shield against interference.'},{id:'i2',n:'ADC, 8 bits',t:'Converts the signal into numbers. 8 bits give about 50 dB between the strongest and the weakest signal.'},{id:'i3',n:'Microcontroller',t:'Controls the device, the screen and the USB connection.'},{id:'i4',n:'Connectors for PortaPack',t:'The board with the screen is put on top of these three connectors.'}],
 photos:[
  {tab:'Photo of the H2',src:'pp-front',w:670,h:768,alt:'HackRF One with the PortaPack H2 add-on in a hand, the Capture program is on the screen',cap:mh+'. The case is 3D printed, yours may be different',m:[['ant',11.3,7,24,5],['scr',48,39],['whl',45.5,84,31,91],['pwr',57,81],['btn',80.5,69.5,90,58]]},
  {tab:'The HackRF board',src:'hackrf-inside',w:1400,h:847,alt:'The HackRF One board without the add-on',cap:fd0+'. This board is under the screen',m:[['ant',5.5,73],['rst',9,17.5],['dfu',9,32],['usb',90,32],['clk',95,55.5],['clk',95,75.5],['i1',27,57],['i2',39,19.5],['i3',70,50],['i4',52.8,53]]}],
 seq:{title:'Without a laptop',text:'The device has a battery, a screen and a card, so it works on its own. Put the actions in order.',items:{a:'Screw the antenna onto the ANTENNA connector',b:'Insert the microSD card',c:'Switch the device on',h:'Check the charge and the card at the top of the screen',d:'Open Capture and set the frequency',e:'Choose a Rate of no more than 1000k',f:'Start recording',g:'Stop recording'},
  need:[['a','c','The antenna is attached while the device is off.'],['b','c','The card is inserted before switching on so that the device can see it.'],['c','h','No icons are visible on a screen that is off.'],['h','d','First the charge and the card: without a card there will be no recording.'],['c','d','Capture is opened when the device is on.'],['d','e','The Rate is chosen in Capture.'],['d','f','Without a frequency there is nothing to record.'],['e','f','First the Rate: the card may not keep up with a wider band.'],['f','g','You can stop only a recording that has started.']],
  after:'Two files with the same name will appear on the card in the CAPTURES folder: BBD_0001.C16 is the signal itself, BBD_0001.TXT holds the frequency and the rate.'},
 src:[['Mayhem: description of the device and its programs','https://github.com/portapack-mayhem/mayhem-firmware/wiki'],['HackRF documentation','https://hackrf.readthedocs.io/en/stable/hackrf_one.html']]};

/* ================= LimeSDR ================= */
D.lime={name:'LimeSDR-USB',short:'LimeSDR',what:'two receivers, 12 bits, USB 3.0',
 intro:'A board with two receivers and two transmitters: from 100 kHz to 3.8 GHz, a bandwidth of up to 61.44 MHz, 12 bits. In this course it only receives.',
 parts:[
  {id:'h1',n:'RX1_H',t:'Input of the first receiver, best at 2.0–2.6 GHz. In the program it is LNAH.',w:'U.FL connectors are tiny: press straight down, remove without tilting. They survive only a few dozen connections.',q:'Where do you connect the antenna for the first receiver to listen at 2.4 GHz?'},
  {id:'l1',n:'RX1_L',t:'Input of the first receiver, best at 700–900 MHz. In the program it is LNAL.',q:'Where do you connect the antenna for the first receiver to listen at 868 MHz?'},
  {id:'w1',n:'RX1_W',t:'Wideband input of the first receiver: 0.7–2.6 GHz. In the program it is LNAW.',q:'Which input of the first receiver is suitable for 1.8 GHz?'},
  {id:'r2',n:'RX2_H, RX2_L, RX2_W',t:'The same three inputs of the second receiver. Both work synchronously, so after calibration you can compare the phase and find the direction.',q:'Where are the inputs of the second receiver?'},
  {id:'tx',n:'TX1_1, TX1_2, TX2_1, TX2_2',t:'Four transmitter outputs.',w:'No antenna is connected here: nothing is transmitted in this course.',q:'To which connectors do you not connect an antenna in class?'},
  {id:'lms',n:'LMS7002M',t:'Radio chip: two receivers and two transmitters in one package.',q:'Where is the chip that contains all the receivers and transmitters?'},
  {id:'fpga',n:'FPGA',t:'Collects samples from the radio chip and prepares them for USB.',q:'What collects the samples and prepares them for USB?'},
  {id:'usb',n:'USB 3.0',t:'Power and data.',w:'In a USB 2.0 port a wideband recording loses samples.',q:'What connects the board to a laptop?'},
  {id:'dc',n:'Power 6–12 V',t:'An external power supply when the USB port is not enough.',q:'Where do you connect the external power supply?'},
  {id:'ck',n:'REF CLK',t:'Input and output of the reference frequency. Needed when several boards work together.',q:'Where are the reference frequency connectors?'}],
 photos:[
  {tab:'Radio part',src:'lime-usb',w:722,h:390,alt:'The LimeSDR-USB board, early version 1.2',cap:myr('LimeSDR-USB')+', '+lic('by/3.0','CC BY 3.0')+'. Early board version 1.2: the layout is almost the same',m:[['h1',44.8,69,49,84],['l1',38.7,72.5,42,90],['w1',32.3,75.5,34.5,93],['r2',25.3,79,25,95],['r2',11.7,65,4.5,72],['tx',19.4,24,12,12],['tx',7.3,41,2.8,52],['lms',28,47],['fpga',55,31],['ck',83,41.5,92,58],['usb',84.5,21,95,14],['dc',75,8,63,11]]},
  {tab:'USB and power',src:'lime-side',w:500,h:251,alt:'The LimeSDR-USB board from the USB 3.0 side',cap:myr('LimeSuite')+', <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener">Apache 2.0</a>',m:[['usb',88,62,94,84],['dc',82.5,38,93,24],['ck',65,75.5,57,93],['fpga',49,47],['lms',28,37]]}],
 seq:{title:'LimeSDR and Raspberry Pi',text:'Instead of a laptop take a Raspberry Pi 4 or 5: it has a USB 3.0 port. You can control it from a phone over SSH.',items:{a:'Connect the antenna to the required RX input',b:'Connect 6–12 V power to the board',c:'Plug the board into the blue USB 3.0 port of the Raspberry Pi',d:'Switch on the Raspberry Pi',e:'Log in over SSH and find the board: LimeUtil --find',f:'Start a scheduled recording'},
  need:[['a','d','The antenna is connected before switching on.'],['b','c','First the board’s own power: a Raspberry Pi 4 gives only 1.2 A to all its USB ports together.'],['c','d','The board is plugged in before switching on.'],['d','e','You can log in only to a Raspberry Pi that is on.'],['e','f','First make sure that the board is visible.']],
  after:'If LimeUtil shows “USB 2.0”, the board is in a black port: move it to a blue one.'},
 src:[['LimeSDR-USB: board files','https://github.com/myriadrf/LimeSDR-USB'],['Lime Suite: driver and inputs','https://github.com/myriadrf/LimeSuite']]};

/* ================= WiFi Pineapple ================= */
D.pine={name:'WiFi Pineapple Mark VII',short:'WiFi Pineapple',what:'Wi-Fi audit, three radio modules',
 intro:'A device for Wi-Fi audits: three 2.4 GHz radio modules and control through a browser. We work only with our own access point and our own phone.',
 parts:[
  {id:'an',n:'Three antennas',t:'One for each radio module.',w:'Screw them on before switching on: transmitting without an antenna can damage a module.',q:'What is connected before switching on so that the radio modules are not damaged?'},
  {id:'bt',n:'Button',t:'During the first setup it confirms that the device is really in your hands.',q:'How do you confirm that the device is in your hands?'},
  {id:'uc',n:'USB-C',t:'Power and a network with the laptop through one cable.',w:'Power supply: 5 V, at least 2 A. Some USB-C PD chargers are not suitable.',q:'Where do you connect the cable from the laptop?'},
  {id:'ua',n:'USB-A',t:'For a 5 GHz adapter or a flash drive with firmware.',q:'Where do you plug in a 5 GHz adapter?'},
  {id:'ld',n:'Indicator',t:'A color LED. If it is not lit, replace the power supply or the cable.',q:'What shows whether the device is getting power?'},
  {id:'vn',n:'Cooling vents',t:'The device gets warm during long work.',w:'Do not put it into a closed case while it is on.',q:'What must not be covered during long work?'}],
 photos:[],nophoto:'We did not find a free photo of this device. Its real look is <a href="https://shop.hak5.org/products/wifi-pineapple" target="_blank" rel="noopener">on the manufacturer’s page</a>. In the model the antennas, ports and button are in the same places, the sizes are approximate.',
 seq:{title:'WiFi Pineapple and a phone',text:'The device runs from a power supply or a power bank and is controlled from a phone browser.',items:{a:'Screw on the three antennas',b:'Connect 5 V power, at least 2 A',c:'Wait until it boots',d:'Connect the phone to the management network of the device',e:'Open http://172.16.42.1:1471',f:'Turn on the filters: only your own devices',g:'Start a Recon scan'},
  need:[['a','b','Antennas come before power: without them transmitting can damage a radio module.'],['b','c','Without power there is nothing to boot.'],['c','d','The management network appears after booting.'],['d','e','The address opens only from the network of the device.'],['e','f','The filters are turned on in the web interface.'],['f','g','First the restrictions, then work on the air.']],
  after:'Protect the management network with a long password: whoever joins it controls the device.'},
 src:[['WiFi Pineapple documentation','https://documentation.hak5.org/wifi-pineapple']]};

/* ================= Raspberry Pi ================= */
D.pi={name:'Raspberry Pi 4 Model B',short:'Raspberry Pi',what:'a sensor that keeps watch by itself',
 intro:'A single-board computer. In this course it is a sensor: it stands near the node, listens to the spectrum around the clock and keeps a log.',
 parts:[
  {id:'pw',n:'USB-C, power',t:'5.1 V, 3 A.',w:'A laptop port or an old charger will not cope: the board will keep restarting.',q:'Where do you connect the 5.1 V, 3 A power supply?'},
  {id:'hd',n:'Two micro-HDMI',t:'For a monitor. The main one is HDMI0, the one closer to the power connector.',q:'Where do you connect a monitor?'},
  {id:'au',n:'Audio',t:'A 3.5 mm jack: sound and video. The sensor does not need it.',q:'Where do you connect headphones?'},
  {id:'u2',n:'USB 2.0',t:'Black ports: keyboard, mouse, HackRF.',w:'All the USB ports together give up to 1.2 A.',q:'Which ports are left for the keyboard and mouse?'},
  {id:'u3',n:'USB 3.0',t:'Blue ports for fast devices. The LimeSDR goes here.',q:'Where do you plug in the LimeSDR?'},
  {id:'et',n:'Ethernet',t:'Wired network. More reliable for a sensor than Wi-Fi.',q:'Where do you connect the network cable?'},
  {id:'gp',n:'GPIO',t:'40 pins for sensors, relays and expansion boards.',w:'The signal pins are designed for 3.3 V. 5 V will damage them.',q:'Where do you connect an external sensor with wires?'},
  {id:'wf',n:'Wi-Fi and Bluetooth',t:'A radio module under a metal shield. It is enough to measure the level of your own access point.',q:'Where is the built-in Wi-Fi module?'},
  {id:'sc',n:'Processor',t:'Four cores. It heats up under a long load: the sensor needs a heat sink.',q:'What do you put a heat sink on?'},
  {id:'sd',n:'microSD',t:'A card with the operating system. The slot is on the underside of the board.',w:'Do not remove the card while the board is on.',q:'Where is the card with the operating system?'}],
 photos:[{tab:'Board',src:'pi4',w:1300,h:828,alt:'The Raspberry Pi 4 Model B board',cap:rpi+', cropped. The microSD slot is on the underside and is not visible in this photo',m:[['pw',10.5,51,5,66],['hd',20.5,58,15,75],['hd',30.5,64,26,82],['au',41,71,37,88],['u2',68,74,80,93],['u3',80,55,93,66],['et',88,42,95,28],['gp',50,17,58,7],['sc',38.5,36],['wf',31,20,20,8]]},
  {tab:'microSD',src:'pi-sd',w:700,h:466,alt:'The microSD card is inserted into the slot on the underside of the board',cap:rpi,m:[['sd',26,54,12,82]]}],
 seq:{title:'Raspberry Pi as a sensor',text:'The sensor must work without a person: start by itself, know the correct time and continue recording after a power failure.',items:{a:'Insert the microSD card with the system',b:'Connect the HackRF to USB',c:'Connect the network cable',d:'Turn on the power',e:'Check the time: timedatectl',f:'Turn on autostart: systemctl enable',g:'Restart the board and check that recording has resumed'},
  need:[['a','d','Without the card the board will not boot.'],['b','d','Devices first, power last.'],['c','d','Cables first, power last.'],['d','e','The time is checked when the board is on.'],['e','f','First the correct time, otherwise the log will start with a wrong date.'],['f','g','Check the recovery after autostart is turned on.']],
  after:'The last step is skipped most often. A sensor that does not come back after a power failure is silent exactly when it is needed.'},
 strip:[['pi-sd','Card: contacts toward the board'],['pi-net','Network: until it clicks'],['pi-power','Power: last']],stripCap:rpi,
 src:[['Raspberry Pi documentation','https://www.raspberrypi.com/documentation/computers/getting-started.html'],['rtl_433','https://github.com/merbanan/rtl_433']]};
D.order=['hackrf','lime','pine','pi'];
root.GEAR=D;
})(window);
